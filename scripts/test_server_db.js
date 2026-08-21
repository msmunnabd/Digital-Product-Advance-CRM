const ftp = require('basic-ftp');
const fs = require('fs');

async function testRemoteDb() {
  const client = new ftp.Client();
  try {
    await client.access({
      host: 'server.webfastdns.com',
      user: process.env.FTP_USER || 'your_ftp_user_here',
      password: process.env.FTP_PASSWORD || 'your_ftp_password_here',
      secure: false
    });
    
    const phpCode = `<?php
header('Content-Type: application/json');
$host = 'localhost';
$user = 'msdigita_crm';
$pass = 'Crm@220225223';
$dbname = 'msdigita_crm';

$conn = @new mysqli($host, $user, $pass, $dbname);
if ($conn->connect_error) {
    echo json_encode([
        'connected' => false,
        'error' => $conn->connect_error,
        'errno' => $conn->connect_errno
    ]);
} else {
    $tables = [];
    $res = $conn->query("SHOW TABLES");
    if ($res) {
        while ($row = $res->fetch_array()) {
            $tables[] = $row[0];
        }
    }
    echo json_encode([
        'connected' => true,
        'table_count' => count($tables),
        'tables' => $tables
    ]);
}
?>`;

    const tmpFile = 'tmp_db_test.php';
    fs.writeFileSync(tmpFile, phpCode, 'utf8');
    await client.uploadFrom(tmpFile, 'db_test.php');
    if (fs.existsSync(tmpFile)) fs.unlinkSync(tmpFile);
    console.log('✅ Uploaded db_test.php successfully');

    // Fetch result from live server
    const res = await fetch('https://crm.msdigitalstore.com/db_test.php');
    const data = await res.json();
    console.log('📡 Database Connection Result on Live Server:\n', JSON.stringify(data, null, 2));

  } catch (err) {
    console.error('Error in test:', err.message);
  } finally {
    client.close();
  }
}

testRemoteDb();
