# === Etapa 1: Build do Frontend React (Vite) ===
FROM node:22-alpine AS frontend
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY index.html vite.config.js ./
COPY public ./public
COPY src ./src
RUN npm run build

# === Etapa 2: Build do Backend Spring Boot com o Frontend embutido ===
FROM eclipse-temurin:25-jdk AS backend
WORKDIR /app
COPY pom.xml mvnw ./
COPY .mvn ./.mvn
RUN chmod +x mvnw
COPY src ./src
# Copia o build do React para dentro dos recursos estáticos do Spring Boot
COPY --from=frontend /app/dist ./src/main/resources/static
RUN ./mvnw package -DskipTests

# === Etapa 3: Imagem final leve apenas com o JRE 25 ===
FROM eclipse-temurin:25-jre
WORKDIR /app
COPY --from=backend /app/target/*.jar app.jar
EXPOSE 8080
ENTRYPOINT ["java", "-jar", "app.jar"]
