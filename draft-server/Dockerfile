# Stage 1: Build the application
FROM docker.io/library/maven:3.9-eclipse-temurin-21-alpine AS build
WORKDIR /app

# Copy pom.xml and download dependencies (this layer will be cached unless pom.xml changes)
COPY pom.xml .
RUN mvn dependency:go-offline -B

# Copy the source files and build the jar
COPY src ./src
RUN mvn clean package -DskipTests

# Stage 2: Create the runtime container
FROM docker.io/library/eclipse-temurin:21-jre-alpine
WORKDIR /app

# Copy the built jar from the build stage
COPY --from=build /app/target/draft-server-0.0.1-SNAPSHOT.jar app.jar

# Expose port 8080
EXPOSE 8080

# Run the jar file
ENTRYPOINT ["java", "-jar", "app.jar"]
