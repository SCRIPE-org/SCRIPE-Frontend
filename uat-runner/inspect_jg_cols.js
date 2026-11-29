const { queryDbJson } = require('./db');

const cols = queryDbJson(`
  SELECT column_name, data_type 
  FROM information_schema.columns 
  WHERE table_schema = 'hrms' AND table_name = 'job_grades'
  ORDER BY ordinal_position;
`);
console.log('job_grades columns:', cols);

