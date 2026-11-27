FROM maven:3.9.9-eclipse-temurin-21-alpine AS build
WORKDIR /app

# Configure Google Cloud Maven Mirror to avoid HTTP 429 rate limits on cloud builders
COPY settings.xml /root/.m2/settings.xml
COPY pom.xml .
COPY .mvn ./.mvn
COPY src ./src

RUN mvn clean package -DskipTests -s /root/.m2/settings.xml

FROM eclipse-temurin:21-jre-alpine
WORKDIR /app
COPY --from=build /app/target/*.jar app.jar
EXPOSE 8080
ENTRYPOINT ["java", "-jar", "app.jar"]
