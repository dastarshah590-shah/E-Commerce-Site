FROM mcr.microsoft.com/dotnet/sdk:8.0 AS build
WORKDIR /src

COPY ModernStore.Api.csproj .
RUN dotnet restore

COPY . .
RUN dotnet publish ModernStore.Api.csproj -c Release -o /app/publish

FROM mcr.microsoft.com/dotnet/aspnet:8.0 AS runtime
WORKDIR /app
ENV PORT=5000
EXPOSE 5000

COPY --from=build /app/publish .
ENTRYPOINT ["dotnet", "ModernStore.Api.dll"]
