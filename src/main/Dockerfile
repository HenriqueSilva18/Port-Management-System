# ----------------------------
# Stage 1: Build and publish
# ----------------------------
FROM mcr.microsoft.com/dotnet/sdk:8.0 AS build
WORKDIR /src

# Copy project files first (improves build cache)
COPY PiraeusPort.sln ./
COPY WebApi/*.csproj WebApi/
COPY DataModel/*.csproj DataModel/

# Restore dependencies
RUN dotnet restore

# Copy the rest of the source code
COPY . .

# Build and publish in Release mode
RUN dotnet publish WebApi/WebApi.csproj -c Release -o /app/publish

# ----------------------------
# Stage 2: Runtime container
# ----------------------------
FROM mcr.microsoft.com/dotnet/aspnet:8.0 AS runtime
WORKDIR /app

# Expose the port used by .NET
EXPOSE 8080

# Copy published output from the previous stage
COPY --from=build /app/publish .

# Entry point
ENTRYPOINT ["dotnet", "WebApi.dll"]
