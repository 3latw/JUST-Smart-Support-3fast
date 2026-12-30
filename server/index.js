import {createApp} from './app.js';
import {requestOllama} from './ai.js';
const env=process.env;
const demo=env.DEMO_MODE==='true'||(env.DEMO_MODE!=='false'&&env.NODE_ENV!=='production');
const config={demo,jwtSecret:env.JWT_SECRET,file:env.SQLITE_FILE,databaseUrl:env.DATABASE_URL,secure:env.COOKIE_SECURE==='true',adminEmail:env.ADMIN_EMAIL,adminPassword:env.ADMIN_PASSWORD,universityDomain:env.UNIVERSITY_DOMAIN,mailKey:env.RESEND_API_KEY,mailFrom:env.EMAIL_FROM,ollamaModel:env.OLLAMA_MODEL==='off'?undefined:(env.OLLAMA_MODEL||'qwen2.5:1.5b'),ollamaEnhance:true,ollamaUrl:env.OLLAMA_URL,ollamaNumThread:env.OLLAMA_NUM_THREAD,ollamaKeepAlive:env.OLLAMA_KEEP_ALIVE,aiKey:env.OPENAI_API_KEY,aiModel:env.OPENAI_MODEL,cloudChatEnabled:env.OPENAI_CHAT_ENABLED==='true'};
const app=await createApp(config);
const port=Number(env.PORT||3000);
app.server.listen(port,env.HOST||'127.0.0.1',()=>{
 console.log('JUST Smart Support listening on port '+port+' ('+(demo?'demo':'production')+')');
 // Keep startup light on CPU-only laptops. Advanced users can opt in to warm-up.
 if(config.ollamaModel&&env.OLLAMA_WARMUP==='true')void requestOllama('generate',{prompt:''},config).then(result=>console.log(result?'Ollama model warmed.':'Ollama warm-up unavailable; requests can still retry.'));
});
for(const signal of ['SIGINT','SIGTERM'])process.on(signal,async()=>{await app.close();process.exit(0)});

