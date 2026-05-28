const bcrypt = require('bcryptjs');

const hashedPassword = bcrypt.hashSync("111",10);
console.log(hashedPassword);