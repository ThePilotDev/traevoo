const { Client } = require('pg');
const fs = require('fs');
const sql = fs.readFileSync('C:/Users/Jose/Documents/traevoo/supabase/subs-data.sql','utf8');
const projects = [
  ['aws-0-us-east-2.pooler.supabase.com','kvaltsoikkxmcgfrprfv'],
  ['aws-1-us-west-2.pooler.supabase.com','hkeaninenwvaqiyjmzfo']
];
(async()=>{
  for (const [host, ref] of projects) {
    const c = new Client({ host, port:5432, user:'postgres.'+ref, password: process.env.SB_PASS, database:'postgres', ssl:{rejectUnauthorized:false} });
    await c.connect();
    await c.query(sql);
    const r = await c.query("select count(*)::int n from public.products where subcategory is not null");
    console.log(ref, 'con subcategoria:', r.rows[0].n);
    await c.end();
  }
})();
