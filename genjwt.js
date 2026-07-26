const jwt = require('jsonwebtoken');
const secret = 'dev_secret_change_me';
console.log(jwt.sign({ sub: '0127de21-c537-41bd-ab64-ddf389e8ba7c', role: 'admin' }, secret, { expiresIn: '8h' }));
