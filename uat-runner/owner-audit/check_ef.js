const { queryDb } = require('../db');
console.log(queryDb("SELECT table_schema, table_name FROM information_schema.tables WHERE table_name ILIKE '%migration%';"));

