-- CreateTable
CREATE TABLE "countries" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "flagEmoji" TEXT NOT NULL,
    "flagUrl" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "countries_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "national_teams" (
    "id" TEXT NOT NULL,
    "countryId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "shortName" TEXT NOT NULL,
    "gender" TEXT NOT NULL DEFAULT 'MALE',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "national_teams_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "clubs" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "shortName" TEXT NOT NULL,
    "countryId" TEXT NOT NULL,
    "logoUrl" TEXT,
    "foundedYear" INTEGER,
    "stadium" TEXT,
    "primaryColor" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "clubs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "players" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "firstName" TEXT,
    "lastName" TEXT,
    "fullName" TEXT NOT NULL,
    "displayName" TEXT NOT NULL,
    "knownAs" TEXT,
    "dateOfBirth" TIMESTAMP(3),
    "nationalityId" TEXT NOT NULL,
    "heightCm" INTEGER,
    "preferredFoot" TEXT NOT NULL DEFAULT 'Unknown',
    "positionCategory" TEXT NOT NULL,
    "specificPosition" TEXT,
    "avatarUrl" TEXT,
    "isRetired" BOOLEAN NOT NULL DEFAULT false,
    "trophiesWon" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "players_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "player_clubs" (
    "id" TEXT NOT NULL,
    "playerId" TEXT NOT NULL,
    "clubId" TEXT NOT NULL,
    "startDate" TIMESTAMP(3),
    "endDate" TIMESTAMP(3),
    "startYear" INTEGER NOT NULL,
    "endYear" INTEGER,
    "shirtNumber" INTEGER,
    "isCurrent" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "player_clubs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "player_national_teams" (
    "id" TEXT NOT NULL,
    "playerId" TEXT NOT NULL,
    "nationalTeamId" TEXT NOT NULL,
    "caps" INTEGER NOT NULL DEFAULT 0,
    "goals" INTEGER NOT NULL DEFAULT 0,
    "startDate" TIMESTAMP(3),
    "endDate" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "player_national_teams_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "transfers" (
    "id" TEXT NOT NULL,
    "playerId" TEXT NOT NULL,
    "fromClubId" TEXT,
    "toClubId" TEXT NOT NULL,
    "transferDate" TIMESTAMP(3),
    "transferYear" INTEGER NOT NULL,
    "feeAmount" DOUBLE PRECISION,
    "feeCurrency" TEXT NOT NULL DEFAULT 'EUR',
    "isLoan" BOOLEAN NOT NULL DEFAULT false,
    "isFree" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "transfers_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "player_valuations" (
    "id" TEXT NOT NULL,
    "playerId" TEXT NOT NULL,
    "valuationDate" TIMESTAMP(3) NOT NULL,
    "valuationAmount" DOUBLE PRECISION NOT NULL,
    "currency" TEXT NOT NULL DEFAULT 'EUR',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "player_valuations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "external_identities" (
    "id" TEXT NOT NULL,
    "entityType" TEXT NOT NULL,
    "internalId" TEXT NOT NULL,
    "provider" TEXT NOT NULL,
    "externalId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "external_identities_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "data_releases" (
    "id" TEXT NOT NULL,
    "version" TEXT NOT NULL,
    "dataDate" TIMESTAMP(3) NOT NULL,
    "importedDate" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "sourceProvider" TEXT NOT NULL,
    "sourceVersion" TEXT,
    "playerCount" INTEGER NOT NULL DEFAULT 0,
    "clubCount" INTEGER NOT NULL DEFAULT 0,
    "transferCount" INTEGER NOT NULL DEFAULT 0,
    "countryCount" INTEGER NOT NULL DEFAULT 0,
    "status" TEXT NOT NULL DEFAULT 'DRAFT',
    "notes" TEXT,
    "previousReleaseId" TEXT,
    "checksum" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "data_releases_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "media_assets" (
    "id" TEXT NOT NULL,
    "entityType" TEXT NOT NULL,
    "entityId" TEXT NOT NULL,
    "assetType" TEXT NOT NULL,
    "url" TEXT NOT NULL,
    "provider" TEXT NOT NULL,
    "licenseType" TEXT NOT NULL DEFAULT 'EDITORIAL',
    "attribution" TEXT,
    "isApprovedForProduction" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "media_assets_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "countries_code_key" ON "countries"("code");

-- CreateIndex
CREATE INDEX "clubs_countryId_idx" ON "clubs"("countryId");

-- CreateIndex
CREATE UNIQUE INDEX "players_slug_key" ON "players"("slug");
CREATE INDEX "players_nationalityId_idx" ON "players"("nationalityId");
CREATE INDEX "players_positionCategory_idx" ON "players"("positionCategory");
CREATE INDEX "players_displayName_idx" ON "players"("displayName");
CREATE INDEX "players_fullName_idx" ON "players"("fullName");

-- CreateIndex
CREATE INDEX "player_clubs_playerId_idx" ON "player_clubs"("playerId");
CREATE INDEX "player_clubs_clubId_idx" ON "player_clubs"("clubId");
CREATE UNIQUE INDEX "player_clubs_playerId_clubId_startYear_key" ON "player_clubs"("playerId", "clubId", "startYear");

-- CreateIndex
CREATE INDEX "player_national_teams_playerId_idx" ON "player_national_teams"("playerId");
CREATE INDEX "player_national_teams_nationalTeamId_idx" ON "player_national_teams"("nationalTeamId");
CREATE UNIQUE INDEX "player_national_teams_playerId_nationalTeamId_key" ON "player_national_teams"("playerId", "nationalTeamId");

-- CreateIndex
CREATE INDEX "transfers_playerId_idx" ON "transfers"("playerId");
CREATE INDEX "transfers_fromClubId_idx" ON "transfers"("fromClubId");
CREATE INDEX "transfers_toClubId_idx" ON "transfers"("toClubId");

-- CreateIndex
CREATE INDEX "player_valuations_playerId_idx" ON "player_valuations"("playerId");

-- CreateIndex
CREATE INDEX "external_identities_internalId_idx" ON "external_identities"("internalId");
CREATE UNIQUE INDEX "external_identities_provider_entityType_externalId_key" ON "external_identities"("provider", "entityType", "externalId");

-- CreateIndex
CREATE UNIQUE INDEX "data_releases_version_key" ON "data_releases"("version");

-- CreateIndex
CREATE INDEX "media_assets_entityId_idx" ON "media_assets"("entityId");
CREATE UNIQUE INDEX "media_assets_entityType_entityId_assetType_key" ON "media_assets"("entityType", "entityId", "assetType");

-- AddForeignKey
ALTER TABLE "national_teams" ADD CONSTRAINT "national_teams_countryId_fkey" FOREIGN KEY ("countryId") REFERENCES "countries"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "clubs" ADD CONSTRAINT "clubs_countryId_fkey" FOREIGN KEY ("countryId") REFERENCES "countries"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "players" ADD CONSTRAINT "players_nationalityId_fkey" FOREIGN KEY ("nationalityId") REFERENCES "countries"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "player_clubs" ADD CONSTRAINT "player_clubs_playerId_fkey" FOREIGN KEY ("playerId") REFERENCES "players"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "player_clubs" ADD CONSTRAINT "player_clubs_clubId_fkey" FOREIGN KEY ("clubId") REFERENCES "clubs"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "player_national_teams" ADD CONSTRAINT "player_national_teams_playerId_fkey" FOREIGN KEY ("playerId") REFERENCES "players"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "player_national_teams" ADD CONSTRAINT "player_national_teams_nationalTeamId_fkey" FOREIGN KEY ("nationalTeamId") REFERENCES "national_teams"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "transfers" ADD CONSTRAINT "transfers_playerId_fkey" FOREIGN KEY ("playerId") REFERENCES "players"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "transfers" ADD CONSTRAINT "transfers_fromClubId_fkey" FOREIGN KEY ("fromClubId") REFERENCES "clubs"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "transfers" ADD CONSTRAINT "transfers_toClubId_fkey" FOREIGN KEY ("toClubId") REFERENCES "clubs"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "player_valuations" ADD CONSTRAINT "player_valuations_playerId_fkey" FOREIGN KEY ("playerId") REFERENCES "players"("id") ON DELETE CASCADE ON UPDATE CASCADE;
