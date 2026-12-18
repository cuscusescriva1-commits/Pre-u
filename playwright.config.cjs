const {defineConfig,devices}=require('@playwright/test');
const localBrowser=process.env.PRESU_CHROMIUM_PATH;
module.exports=defineConfig({
  testDir:'./tests/e2e',fullyParallel:false,workers:1,timeout:25000,
  use:{baseURL:'http://127.0.0.1:8765',trace:'retain-on-failure',screenshot:'only-on-failure'},
  webServer:{command:'python3 -m http.server 8765 --bind 127.0.0.1',url:'http://127.0.0.1:8765',reuseExistingServer:false},
  projects:[
    {name:'chromium-mobile',use:{...devices['iPhone 12'],browserName:'chromium',viewport:{width:390,height:844},launchOptions:localBrowser?{executablePath:localBrowser,args:['--no-sandbox','--disable-dev-shm-usage']}:undefined}},
    {name:'webkit-iphone',use:{...devices['iPhone 12'],browserName:'webkit',viewport:{width:390,height:844}}}
  ]
});
