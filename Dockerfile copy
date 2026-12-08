FROM nginx:latest
# 覆盖默认站点配置（务必包含 try_files，见下方）
COPY nginx.conf /etc/nginx/conf.d/default.conf
# 把打包产物复制进镜像
COPY dist/ /usr/share/nginx/html/
EXPOSE 80