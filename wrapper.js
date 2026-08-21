const fs = require('fs');
try {
  module.exports = require('./backend/server.js');
} catch (e) {
  fs.writeFileSync(__dirname + '/startup_error.log', e.stack);
}
