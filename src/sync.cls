/**
 * 批处理类：将 Account 及其关联的 MarketingConsent__c 数据同步至 Audience_user__c
 * 用途：每日定时同步给 Quick Audience 做人群画像
 * 同步条件：Account 是个人账户（全量同步）
 */
public class NB_SyncAudienceDataBatch implements Database.Batchable<sObject> {

    /**
     * start 方法：查询所有符合条件的 Account
     * 条件：记录类型为 PersonAccount
     */
    public Database.QueryLocator start(Database.BatchableContext BC) {
        String query = 'SELECT Id, PersonEmail, IsCompany__c, PersonBirthdate, PersonMobilePhone, Actual_Name__pc, Status__pc, ' +
                    'Gender__pc, HobbiesAndInterests__pc, Province__c, City__c, FirstName, LastName ' + 
                    'FROM Account ' +
                    'WHERE RecordType.DeveloperName = \'PersonAccount\'';
        return Database.getQueryLocator(query);
    }

    /**
     * execute 方法：对每一批 Account 数据执行同步逻辑
     */
    public void execute(Database.BatchableContext BC, List<Account> scope) {
        System.debug('=== EXECUTE 方法执行，scope 大小: ' + scope.size());

        // 收集所有 Account Id
        Set<Id> accountIds = new Set<Id>();
        for (Account acc : scope) {
            accountIds.add(acc.Id);
        }

        // 批量查询对应的 MarketingConsent__c 记录
        Map<Id, MarketingConsent__c> consentMap = new Map<Id, MarketingConsent__c>();
        for (MarketingConsent__c mc : [
                SELECT Id, Account__c, Call__c, SMS__c, Email__c, Post__c, WeChat__c, Subscribed__c
                FROM MarketingConsent__c
                WHERE Account__c IN :accountIds
        ]) {
            consentMap.put(mc.Account__c, mc);
        }
        
        Map<Id, String> relationshipMap = new Map<Id, String>();
        for (Customer_Relationship__c rt : [
                SELECT
                        Id,Mobile_Number__c,Account__c
                FROM Customer_Relationship__c
                WHERE Account__c IN :accountIds
                AND Is_Primary__c = TRUE
        ]) {
            relationshipMap.put(rt.Account__c, rt.Mobile_Number__c);
        }

        // 1. 最早订单（首次购车时间）
        Map<Id, Datetime> firstOrderMap = new Map<Id, Datetime>();
        Map<Id, Datetime> lastOrderMap = new Map<Id, Datetime>();

        for (Order ord : [
            SELECT AccountId, CreatedDate
            FROM Order
            WHERE AccountId IN :accountIds
            ORDER BY CreatedDate ASC
        ]) {
            // 最早：第一次出现的就是最早的
            if (!firstOrderMap.containsKey(ord.AccountId)) {
                firstOrderMap.put(ord.AccountId, ord.CreatedDate);
            }
            // 最晚：不断覆盖，最后留下的就是最晚的
            lastOrderMap.put(ord.AccountId, ord.CreatedDate);
        }

        // 3. 是否有进行中的 Opportunity
        Set<Id> hasOpenOppAccounts = new Set<Id>();
        for (Opportunity opp : [
            SELECT AccountId
            FROM Opportunity
            WHERE AccountId IN :accountIds AND IsClosed = false
        ]) {
            hasOpenOppAccounts.add(opp.AccountId);
        }

        // 4. 赢单数量
        Map<Id, Integer> wonOppCountMap = new Map<Id, Integer>();
        for (Opportunity opp : [
            SELECT AccountId
            FROM Opportunity
            WHERE AccountId IN :accountIds AND StageName = 'Closed Won'
        ]) {
            if (!wonOppCountMap.containsKey(opp.AccountId)) {
                wonOppCountMap.put(opp.AccountId, 0);
            }
            wonOppCountMap.put(opp.AccountId, wonOppCountMap.get(opp.AccountId) + 1);
        }

        // ========== [本次新增 START] 两个人群布尔 + 各自明细（互相独立，无优先级）==========
        // 人群1 Has_Bentayga_Lost_24M__c = Opp条件 + SMS Consent
        //   明细（仅布尔 true 时有值，否则空）：Has_Closed_Lost__c / Last_Closed_Lost_Date__c
        //         / Last_Closed_Lost_Reason__c / Last_Closed_Lost_Model__c / Last_Closed_Lost_Engine_Type__c
        // 人群2 Has_FS_V6_Hybrid_Lost__c = Opp条件 + SMS Consent
        //   明细（仅布尔 true 时有值，否则空）：Last_FS_V6_Hybrid_Lost_Date__c / Reason / Model / Engine_Type
        // 两个人群互不影响，可同时为 true，各自写各自的明细字段
        //
        // --- 人群1 Opp：24M + Closed Lost + 四种原因 + Bentayga/BentaygaEWB ---
        Map<Id, Opportunity> bentaygaLostMatchMap = new Map<Id, Opportunity>();
        Date rolling24MonthsStart = Date.today().addMonths(-24);
        Set<String> bentaygaLostReasons = new Set<String>{
            'Z2L2', // Purchase Price
            'Z2LB', // Competitor Offer
            'Z2L3', // Design
            'Z2L5'  // Engine/Powertrain
        };
        Set<String> bentaygaModels = new Set<String>{
            'Bentayga',
            'BentaygaEWB'
        };
        for (Opportunity opp : [
            SELECT AccountId, CloseDate, ClosedReason__c,
                   VehicleOfInterest__r.Model__c, VehicleOfInterest__r.Engine_Type__c
            FROM Opportunity
            WHERE AccountId IN :accountIds
              AND StageName = 'Closed Lost'
              AND CloseDate >= :rolling24MonthsStart
              AND ClosedReason__c IN :bentaygaLostReasons
              AND VehicleOfInterest__r.Model__c IN :bentaygaModels
            ORDER BY CloseDate DESC
        ]) {
            if (!bentaygaLostMatchMap.containsKey(opp.AccountId)) {
                bentaygaLostMatchMap.put(opp.AccountId, opp); // 多条时取 CloseDate 最近
            }
        }

        // --- 人群2 Opp：Closed Lost + FlyingSpur + V6 Hybrid（不限时间、不限原因）---
        Map<Id, Opportunity> fsV6HybridLostMatchMap = new Map<Id, Opportunity>();
        for (Opportunity opp : [
            SELECT AccountId, CloseDate, ClosedReason__c,
                   VehicleOfInterest__r.Model__c, VehicleOfInterest__r.Engine_Type__c
            FROM Opportunity
            WHERE AccountId IN :accountIds
              AND StageName = 'Closed Lost'
              AND VehicleOfInterest__r.Model__c = 'FlyingSpur'
              AND VehicleOfInterest__r.Engine_Type__c = 'V6 Hybrid'
            ORDER BY CloseDate DESC
        ]) {
            if (!fsV6HybridLostMatchMap.containsKey(opp.AccountId)) {
                fsV6HybridLostMatchMap.put(opp.AccountId, opp);
            }
        }
        // ========== [本次新增 END] 两个人群布尔 + 各自明细 ==========

        // 5. Vehicle 数据
        Map<Id, List<Vehicle__c>> vehicleMap = new Map<Id, List<Vehicle__c>>();
        for (Vehicle__c veh : [
            SELECT Id, Account__c, ProductModel__c, Product__r.Special_Edition__c
            FROM Vehicle__c
            WHERE Account__c IN :accountIds
        ]) {
            if (!vehicleMap.containsKey(veh.Account__c)) {
                vehicleMap.put(veh.Account__c, new List<Vehicle__c>());
            }
            vehicleMap.get(veh.Account__c).add(veh);
        }

        // 6. VehicleInterest: Future_Product_Interest（兴趣）
        Map<Id, VehicleInterest__c> futureInterestMap = new Map<Id, VehicleInterest__c>();
        for (VehicleInterest__c vi : [
            SELECT Id, Account__c, ICE_interest__c, PHEV_interest__c, BEV_interest__c, CreatedDate
            FROM VehicleInterest__c
            WHERE Account__c IN :accountIds
              AND RecordType.DeveloperName = 'Future_Product_Interest'
            ORDER BY CreatedDate DESC
        ]) {
            if (!futureInterestMap.containsKey(vi.Account__c)) {
                futureInterestMap.put(vi.Account__c, vi);
            }
        }

        // 7. VehicleInterest: Non_Bentley_Garage（拥有）
        Map<Id, VehicleInterest__c> nonBentleyGarageMap = new Map<Id, VehicleInterest__c>();
        for (VehicleInterest__c vi : [
            SELECT Id, Account__c, ICE_owner__c, PHEV_owner__c, BEV_owner__c, CreatedDate
            FROM VehicleInterest__c
            WHERE Account__c IN :accountIds
              AND RecordType.DeveloperName = 'Non_Bentley_Garage'
            ORDER BY CreatedDate DESC
        ]) {
            if (!nonBentleyGarageMap.containsKey(vi.Account__c)) {
                nonBentleyGarageMap.put(vi.Account__c, vi);
            }
        }

        List<Audience_User__c> newRecords = new List<Audience_User__c>();
        // 遍历 Account
        for (Account acc : scope) {
            Audience_User__c newRecord = new Audience_User__c();
            newRecord.Account__c = acc.Id;
            
            // -------- 基础信息（从 Account 同步）--------
            newRecord.User_Name__c = acc.Actual_Name__pc;          // 姓名
            newRecord.First_Name__c = acc.FirstName;
            newRecord.Last_Name__c  = acc.LastName;
            newRecord.Gender__c = acc.Gender__pc;
            newRecord.Birthday__c = acc.PersonBirthdate;          // 生日
            
            if (relationshipMap.containsKey(acc.Id)) {
                newRecord.Mobile_Phone__c = relationshipMap.get(acc.Id);
            } else {
                newRecord.Mobile_Phone__c = acc.PersonMobilePhone;
            }
            newRecord.Email__c = acc.PersonEmail;                 // 邮箱
      
            // 1. 确定数据源：优先 Actual_Name__pc，其次 LastName，最后 FirstName
            String rawName = String.isNotBlank(acc.LastName) ? acc.LastName: 
                            (String.isNotBlank(acc.Actual_Name__pc) ? acc.Actual_Name__pc : acc.FirstName);

            String salutationText = '';

            // 定义常见公司后缀
            Set<String> companySuffixes = new Set<String>{
                '公司', '集团', '工厂', '银行'
            };

            if (String.isNotBlank(rawName)) {
                // 2. 清洗数据：去除首尾空格，并清理掉 * 、- 等常见脏字符
                rawName = rawName.trim().replace('*', '').replace('-', '').replace('_', '').trim();
                
                // 3. 判断是否为公司名
                Boolean isCompany = false;
                for (String suffix : companySuffixes) {
                    if (rawName.contains(suffix)) {
                        isCompany = true;
                        break;
                    }
                }

                if (isCompany) {
                    // 公司名：直接使用原名（做好长度截断保护，防止超长报错）
                    salutationText = rawName.length() > 50 ? rawName.substring(0, 50) : rawName;
                } else {
                    // 4. 个人名逻辑：提取第一个有效的字符（跳过数字或特殊符号）
                    String prefix = '';
                    for (Integer i = 0; i < rawName.length(); i++) {
                        String tempChar = rawName.substring(i, i+1);
                        // 判断是否为字母（包含拼音和英文字母）
                        if (tempChar.isAlpha()) {
                            prefix = tempChar;
                            break; // 找到第一个就退出循环
                        }
                    }
                    // 5. 字母转大写（拼音首字母大写，汉字不受影响）
                    if (String.isNotBlank(prefix) && prefix.isAlpha()) {
                        prefix = prefix.toUpperCase();
                    }
                    
                    // 6. 根据 Gender__pc 判断性别后缀
                    String title = '';
                    if (acc.Gender__pc == 'Male') {
                        title = '先生';
                    } else if (acc.Gender__pc == 'Female') {
                        title = '女士';
                    }
                    // 如果性别为空，title 保持空字符串，最终结果如 "丁" 或 "H"
                    
                    // 拼接称呼
                    salutationText = prefix + title;
                }
            }

            // 赋值（请确保 API Name 与你实际创建的一致）
            newRecord.Salutation__c = salutationText;

            newRecord.Is_Car_Owner__c = acc.Status__pc == 'CustomerOwnership';
            newRecord.Is_Corporate_Customer__c = acc.IsCompany__c;
            newRecord.Is_Company__c = acc.IsCompany__c;// 如果这个字段和上面重复，建议后续清理掉一个
            
            // 状态字段
            String status = acc.Status__pc;
            newRecord.Is_Prospect_Status__c = (status == 'Prospect');
            newRecord.Is_Disposer_Status__c = (status == 'Disposer');
            newRecord.Is_CustomerOnboarding_Status__c = (status == 'CustomerOnboarding');
            newRecord.Is_CustomerOwnership_Status__c = (status == 'CustomerOwnership');

            // 直接映射字段
            newRecord.Hobbies__c = acc.HobbiesAndInterests__pc;
            newRecord.Province__c = acc.Province__c;
            newRecord.City__c = acc.City__c;

            // 首次购车年龄 = 最早订单年份 - 出生年份
            if (firstOrderMap.containsKey(acc.Id) && acc.PersonBirthdate != null) {
                Integer firstOrderYear = firstOrderMap.get(acc.Id).year();
                Integer birthYear = acc.PersonBirthdate.year();
                newRecord.Age_At_First_Purchase__c = firstOrderYear - birthYear;
            }

            // 最新订单日期
            if (lastOrderMap.containsKey(acc.Id)) {
                newRecord.Last_Purchase_Date__c = lastOrderMap.get(acc.Id).date();
            }

            // -------- 5 个渠道营销同意（从 MarketingConsent__c 获取）--------
            MarketingConsent__c consent = consentMap.get(acc.Id);
            if (consent != null) {
                newRecord.Has_Phone_Consent__c = (consent.Call__c == 'Yes');
                newRecord.Has_SMS_Consent__c = (consent.SMS__c == 'Yes');
                newRecord.Has_Email_Consent__c = (consent.Email__c == 'Yes');
                newRecord.Has_Post_Consent__c = (consent.Post__c == 'Yes');
                newRecord.Has_WeChat_Consent__c = (consent.WeChat__c == 'Yes');
                newRecord.Has_Communication_Consent__c = (consent.Subscribed__c == true);
            } else {
                // 如果没有 MarketingConsent 记录，默认全部为 false
                newRecord.Has_Phone_Consent__c = false;
                newRecord.Has_SMS_Consent__c = false;
                newRecord.Has_Email_Consent__c = false;
                newRecord.Has_Post_Consent__c = false;
                newRecord.Has_WeChat_Consent__c = false;
                newRecord.Has_Communication_Consent__c = false;
            }

            // Opportunity 相关（以下两行是原有逻辑，未改）
            newRecord.Has_Open_Opportunity__c = hasOpenOppAccounts.contains(acc.Id);
            newRecord.Won_Opportunity_Count__c = wonOppCountMap.containsKey(acc.Id)
                ? wonOppCountMap.get(acc.Id)
                : 0;

            // ---------- [本次新增] 赋值：两个人群互相独立 ----------
            // SMS 已在上方写入 Has_SMS_Consent__c；布尔 = Opp命中 AND SMS
            Boolean hasSmsConsent = (newRecord.Has_SMS_Consent__c == true);

            // 人群1
            Boolean bentaygaOppHit = bentaygaLostMatchMap.containsKey(acc.Id);
            newRecord.Has_Bentayga_Lost_24M__c = bentaygaOppHit && hasSmsConsent;
            if (newRecord.Has_Bentayga_Lost_24M__c) {
                Opportunity bOpp = bentaygaLostMatchMap.get(acc.Id);
                newRecord.Has_Closed_Lost__c = true;
                newRecord.Last_Closed_Lost_Date__c = bOpp.CloseDate;
                newRecord.Last_Closed_Lost_Reason__c = bOpp.ClosedReason__c;
                newRecord.Last_Closed_Lost_Model__c = (bOpp.VehicleOfInterest__r != null)
                    ? bOpp.VehicleOfInterest__r.Model__c : null;
                newRecord.Last_Closed_Lost_Engine_Type__c = (bOpp.VehicleOfInterest__r != null)
                    ? bOpp.VehicleOfInterest__r.Engine_Type__c : null;
            } else {
                newRecord.Has_Closed_Lost__c = false;
                // Date/Reason/Model/Engine_Type 不赋值，保持空
            }

            // 人群2（与人群1无关，可同时 true）
            Boolean fsOppHit = fsV6HybridLostMatchMap.containsKey(acc.Id);
            newRecord.Has_FS_V6_Hybrid_Lost__c = fsOppHit && hasSmsConsent;
            if (newRecord.Has_FS_V6_Hybrid_Lost__c) {
                Opportunity fsOpp = fsV6HybridLostMatchMap.get(acc.Id);
                newRecord.Last_FS_V6_Hybrid_Lost_Date__c = fsOpp.CloseDate;
                newRecord.Last_FS_V6_Hybrid_Lost_Reason__c = fsOpp.ClosedReason__c;
                newRecord.Last_FS_V6_Hybrid_Lost_Model__c = (fsOpp.VehicleOfInterest__r != null)
                    ? fsOpp.VehicleOfInterest__r.Model__c : null;
                newRecord.Last_FS_V6_Hybrid_Lost_Engine_Type__c = (fsOpp.VehicleOfInterest__r != null)
                    ? fsOpp.VehicleOfInterest__r.Engine_Type__c : null;
            }
            // ---------- [本次新增 END] ----------

            // Vehicle 相关
            if (vehicleMap.containsKey(acc.Id)) {
                List<Vehicle__c> vehicles = vehicleMap.get(acc.Id);
                Set<String> modelSet = new Set<String>();
                Boolean hasSpecialEdition = false;
                for (Vehicle__c veh : vehicles) {
                    if (String.isNotBlank(veh.ProductModel__c)) {
                        modelSet.add(veh.ProductModel__c);
                    }
                    if (veh.Product__r != null && veh.Product__r.Special_Edition__c == true) {
                        hasSpecialEdition = true;
                    }
                }
                newRecord.Vehicle_Models__c = String.join(new List<String>(modelSet), ',');
                newRecord.Has_Special_Edition__c = hasSpecialEdition;
            } else {
                newRecord.Has_Special_Edition__c = false;
            }

            // VehicleInterest: 兴趣
            if (futureInterestMap.containsKey(acc.Id)) {
                VehicleInterest__c vi = futureInterestMap.get(acc.Id);
                newRecord.Interest_Gasoline__c = (vi.ICE_interest__c == 'Yes');
                newRecord.Interest_PHEV__c = (vi.PHEV_interest__c == 'Yes');
                newRecord.Interest_BEV__c = (vi.BEV_interest__c == 'Yes');
            } else {
                newRecord.Interest_Gasoline__c = false;
                newRecord.Interest_PHEV__c = false;
                newRecord.Interest_BEV__c = false;
            }

            // VehicleInterest: 拥有
            if (nonBentleyGarageMap.containsKey(acc.Id)) {
                VehicleInterest__c vi = nonBentleyGarageMap.get(acc.Id);
                newRecord.Owns_Gasoline__c = (vi.ICE_owner__c == 'Yes');
                newRecord.Owns_PHEV__c = (vi.PHEV_owner__c == 'Yes');
                newRecord.Owns_BEV__c = (vi.BEV_owner__c == 'Yes');
            } else {
                newRecord.Owns_Gasoline__c = false;
                newRecord.Owns_PHEV__c = false;
                newRecord.Owns_BEV__c = false;
            }

            newRecords.add(newRecord);
        }

        // 执行 Insert
        // 使用 as system：本 batch 是系统同步任务，不应受运行用户 FLS 限制
        // （否则会报 Operation failed due to fields being inaccessible on Sobject Audience_User__c）
        if (!newRecords.isEmpty()) {
            insert as system newRecords; 
        }
    }

    public void finish(Database.BatchableContext BC) {

    }
}