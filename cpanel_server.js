const fs = require('fs');
process.on('uncaughtException', (err) => {
  fs.writeFileSync(__dirname + '/uncaught.log', err.stack || err.toString());
});
process.on('unhandledRejection', (err) => {
  fs.writeFileSync(__dirname + '/unhandled.log', err.stack || err.toString());
});
try {
  require('./backend/server.js');
} catch(err) {
  fs.writeFileSync(__dirname + '/startup_error.log', err.stack || err.toString());
}
