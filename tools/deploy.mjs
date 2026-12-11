/* Despliega el entorno correcto: nunca reutiliza un dist de otro entorno. */
import { execFileSync } from 'node:child_process';

const args = process.argv.slice(2);
const projectArg = args.find((a) => a.startsWith('--project='));
const project = projectArg ? projectArg.split('=')[1] : 'traevoo';
const env = project === 'traevoo-staging' ? 'staging' : 'production';

console.log(`desplegando ${project} con entorno ${env}`);
execFileSync(process.execPath, ['tools/build.mjs', '--env=' + env], { stdio: 'inherit' });
execFileSync('npx', ['wrangler', 'pages', 'deploy', 'dist', '--project-name', project, '--commit-dirty=true'], { stdio: 'inherit', shell: true });
