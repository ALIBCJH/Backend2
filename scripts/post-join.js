const http = require('http');

const token = process.argv[2];
if (!token) {
  console.error('Usage: node post-join.js <jwt>');
  process.exit(2);
}

const options = {
  hostname: 'localhost',
  port: 3000,
  path: '/groups/1/join',
  method: 'POST',
  headers: {
    'Authorization': 'Bearer ' + token,
    'Content-Type': 'application/json',
  },
};

const req = http.request(options, (res) => {
  let data = '';
  res.on('data', (chunk) => (data += chunk));
  res.on('end', () => {
    console.log('STATUS', res.statusCode);
    try {
      console.log(JSON.parse(data));
    } catch (e) {
      console.log(data);
    }
  });
});

req.on('error', (e) => console.error('REQUEST ERROR', e));
req.end();
