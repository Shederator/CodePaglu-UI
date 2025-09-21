FROM hapiproject/hapi:latest

# Add PostgreSQL JDBC driver directly to the existing libs directory
USER root
ADD https://jdbc.postgresql.org/download/postgresql-42.7.3.jar /app/postgresql-42.7.3.jar

# Update the Java command to include the PostgreSQL driver in classpath
ENV CLASSPATH="/app/main.war:/app/postgresql-42.7.3.jar:${CLASSPATH}"

USER nonroot
