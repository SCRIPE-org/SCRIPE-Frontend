const { queryDb } = require('./db');

try {
  console.log('staff_documents:');
  console.log(queryDb("SELECT id, staff_member_id, title, document_type, file_name FROM hrms.staff_documents LIMIT 10;"));
} catch (e) {
  console.error(e);
}
