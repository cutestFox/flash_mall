FROM maven:3.9-eclipse-temurin-21 AS build

WORKDIR /app

COPY pom.xml .
COPY api/pom.xml api/
COPY core/pom.xml core/
COPY infra/pom.xml infra/

RUN mvn dependency:go-offline -B

COPY api/src api/src
COPY core/src core/src
COPY infra/src infra/src

    RUN mvn clean package -DskipTests -B

FROM eclipse-temurin:21-jre-alpine

WORKDIR /app

COPY --from=build /app/api/target/*.jar app.jar

EXPOSE 8080

ENTRYPOINT ["java", "-jar", "app.jar"]
