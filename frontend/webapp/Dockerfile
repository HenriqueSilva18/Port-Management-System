FROM nginx:alpine

# Copy the build output to replace the default nginx contents.
COPY dist/webapp /usr/share/nginx/html

# Copy the custom nginx configuration
COPY nginx-spa.conf /etc/nginx/conf.d/default.conf

# Expose port 80
EXPOSE 80
