async function testApi() {
  const loginRes = await fetch('http://localhost:5035/api/v1/identity/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: 'ahly.admin@scripe-dev.local',
      password: 'P@ssw0rd'
    })
  });
  
  const text = await loginRes.text();
  console.log('Login Status:', loginRes.status);
  console.log('Login Body:', text);
}

testApi().catch(console.error);
