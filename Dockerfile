# Stage 1: Build Spring Boot application (Java 25)
FROM maven:3.9-eclipse-temurin-25-alpine AS build
WORKDIR /app

COPY pom.xml .
RUN mvn -B -q dependency:go-offline

COPY src ./src
RUN mvn -B -q package -DskipTests

# Stage 2: Runtime image
FROM eclipse-temurin:25-jre-alpine
WORKDIR /app

RUN addgroup -S eduevent && adduser -S eduevent -G eduevent
USER eduevent

COPY --from=build /app/target/*.jar app.jar

EXPOSE 8080
ENTRYPOINT ["java", "-jar", "app.jar"]
