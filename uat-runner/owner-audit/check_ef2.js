const { queryDb } = require('../db');
console.log(queryDb('SELECT "MigrationId" FROM public."__EFMigrationsHistory" WHERE "MigrationId" ILIKE \'%hrms%\' ORDER BY "MigrationId" DESC LIMIT 5;'));

