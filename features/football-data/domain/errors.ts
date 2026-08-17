/**
 * Football Domain Error Definitions
 */

export class FootballDataError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "FootballDataError";
  }
}

export class EntityNotFoundError extends FootballDataError {
  constructor(entityType: string, id: string) {
    super(`${entityType} with ID '${id}' was not found.`);
    this.name = "EntityNotFoundError";
  }
}

export class DatasetValidationError extends FootballDataError {
  public readonly errors: string[];

  constructor(message: string, errors: string[] = []) {
    super(message);
    this.name = "DatasetValidationError";
    this.errors = errors;
  }
}

export class DuplicateEntityError extends FootballDataError {
  constructor(entityType: string, identifier: string) {
    super(`Duplicate ${entityType} detected with identifier '${identifier}'.`);
    this.name = "DuplicateEntityError";
  }
}

export class InvalidRelationshipError extends FootballDataError {
  constructor(message: string) {
    super(message);
    this.name = "InvalidRelationshipError";
  }
}

export class DataReleaseError extends FootballDataError {
  constructor(message: string) {
    super(message);
    this.name = "DataReleaseError";
  }
}
