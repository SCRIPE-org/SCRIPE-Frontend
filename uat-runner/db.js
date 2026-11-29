const { spawnSync } = require('child_process');

function queryDb(sql) {
  const psqlPath = 'C:\\Program Files\\PostgreSQL\\18\\bin\\psql.exe';
  const env = { ...process.env, PGPASSWORD: '1598741258', PGCLIENTENCODING: 'UTF8' };
  const res = spawnSync(psqlPath, [
    '-h', 'localhost',
    '-U', 'postgres',
    '-d', 'SCRIPE_UAT',
    '-t',
    '-A',
    '-F', '\t',
    '-c', sql
  ], { env, encoding: 'utf8' });

  if (res.error) throw res.error;
  if (res.status !== 0) throw new Error(res.stderr || 'psql error');
  return res.stdout.trim();
}

function queryDbJson(sql) {
  const cleanSql = sql.trim().replace(/;+$/, '');
  const wrappedSql = `SELECT json_agg(t) FROM (${cleanSql}) t;`;
  const raw = queryDb(wrappedSql);
  if (!raw) return [];
  try {
    return JSON.parse(raw);
  } catch (err) {
    console.error('Failed to parse DB JSON:', raw);
    throw err;
  }
}

module.exports = { queryDb, queryDbJson };
