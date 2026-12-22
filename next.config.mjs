export default {
  async headers() {
    return ['/admin/:path*','/api/studio/:path*'].map(source => ({source,headers:[
      {key:'X-Frame-Options',value:'DENY'},
      {key:'Referrer-Policy',value:'no-referrer'},
      {key:'X-Content-Type-Options',value:'nosniff'},
      {key:'Content-Security-Policy',value:"frame-ancestors 'none'; base-uri 'self'; form-action 'self'"}
    ]}))
  }
}
