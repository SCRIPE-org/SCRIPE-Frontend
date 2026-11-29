const { Client } = require('pg');

async function main() {
    const client = new Client({
        connectionString: 'postgresql://postgres:postgres@localhost:5432/SCRIPE_SHARED'
    });
    await client.connect();
    const res = await client.query("SELECT id, title, document_type FROM hrms.staff_documents WHERE title ILIKE '%National ID%'");
    console.log('Found:', res.rows);
    const updateRes = await client.query("UPDATE hrms.staff_documents SET document_type = 0 WHERE title ILIKE '%National ID%' RETURNING id, title, document_type");
    console.log('Updated:', updateRes.rows);
    await client.end();
}

main().catch(err => {
    console.error(err);
    process.exit(1);
});
