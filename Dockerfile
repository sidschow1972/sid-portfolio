FROM nginx:alpine

COPY index.html /usr/share/nginx/html/index.html
COPY styles.css /usr/share/nginx/html/styles.css
COPY weather-app/ /usr/share/nginx/html/weather-app/
COPY images/ /usr/share/nginx/html/images/

EXPOSE 80