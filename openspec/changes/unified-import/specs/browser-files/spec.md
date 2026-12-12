# Spec Delta

## MODIFIED Requirements

### Requirement: Storage that cannot be used
When the browser files store cannot be opened, for example in a private window that refuses IndexedDB, the app SHALL still start. Importing SHALL fail with an error in the import dialog that says the browser does not let the app store files, and the catalog SHALL list no stored entry of any kind.

#### Scenario: Store refused
- **WHEN** opening the store fails and the user starts an import
- **THEN** the import dialog shows an error saying that this browser does not let the app store files, and nothing is stored
