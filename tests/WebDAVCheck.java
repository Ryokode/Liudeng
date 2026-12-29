package app.liudeng.room;

import java.io.*;
import java.net.*;
import java.nio.charset.StandardCharsets;
import java.security.cert.Certificate;
import java.util.Arrays;
import java.util.Base64;
import javax.net.ssl.HttpsURLConnection;

// Run only in a disposable test JVM. No sockets, user directories or accounts.
public final class WebDAVCheck extends HttpsURLConnection {
    public static final String FILE="https://dav.example.invalid/room/Liudeng-Sync.liudeng";
    private static final String AUTH=Base64.getEncoder().encodeToString("fixture:app-password-only".getBytes(StandardCharsets.UTF_8));
    public static volatile byte[] remote;
    public static volatile int version,writes,reads;
    private static boolean oversize;
    private final ByteArrayOutputStream upload=new ByteArrayOutputStream();
    private WebDAVCheck(URL url){super(url);}
    public static void install(){
        URL.setURLStreamHandlerFactory(protocol->!"https".equals(protocol)?null:new URLStreamHandler(){
            protected URLConnection openConnection(URL target) throws IOException {
                if(!FILE.equals(target.toString()))throw new IOException("Unexpected endpoint");
                return new WebDAVCheck(target);
            }
        });
    }
    @Override public String getCipherSuite(){return "";}
    @Override public Certificate[] getLocalCertificates(){return null;}
    @Override public Certificate[] getServerCertificates(){return null;}
    @Override public boolean usingProxy(){return false;}
    @Override public void connect(){}
    @Override public void disconnect(){}
    @Override public OutputStream getOutputStream(){return upload;}
    @Override public InputStream getInputStream(){return new ByteArrayInputStream(remote);}
    @Override public long getContentLengthLong(){return oversize?3_000_000:-1;}
    @Override public String getHeaderField(String name){return "ETag".equals(name)?"\"v"+version+"\"":null;}
    @Override public int getResponseCode() throws IOException {
        if(getUseCaches()||getInstanceFollowRedirects()||getConnectTimeout()<=0||getReadTimeout()<=0||
           getRequestProperty("Cookie")!=null||!"no-store".equals(getRequestProperty("Cache-Control")))return 400;
        if(!("Basic "+AUTH).equals(getRequestProperty("Authorization")))return 401;
        if("GET".equals(getRequestMethod())){
            reads++;
            if(remote==null)return 404;
            return getHeaderField("ETag").equals(getRequestProperty("If-None-Match"))?304:200;
        }
        if(!"PUT".equals(getRequestMethod()))return 405;
        boolean create=remote==null;
        if(create?!"*".equals(getRequestProperty("If-None-Match")):
            !getHeaderField("ETag").equals(getRequestProperty("If-Match")))return 412;
        if(!upload.toString("UTF-8").startsWith("{\"format\":\"liudeng-1\","))return 400;
        writes++;version++;remote=upload.toByteArray();return create?201:204;
    }
    private static void check(boolean condition){if(!condition)throw new AssertionError();}
    public static void main(String[] args) throws Exception {
        install();
        String box="{\"format\":\"liudeng-1\",\"salt\":\"AAAAAAAAAAAAAAAAAAAAAA==\","+
          "\"iv\":\"AAAAAAAAAAAAAAAA\",\"data\":\"AAAAAAAAAAAAAAAAAAAAAAAA\"}";
        check(new WebDAV().run(FILE,AUTH,"","").status==404);
        for(String target:Arrays.asList(FILE.replace("https:","http:"),FILE+"?id=1",FILE+"#other",
                FILE.replace("room/","../"),FILE.replace("dav.","account@dav."),FILE.replace("Sync","Other"))){
            check(new WebDAV().run(target,AUTH,"* ",box).status==0);
            check(new WebDAV().run(target,AUTH,"","").status==0);
        }
        for(String tag:Arrays.asList("W/\"v1\"","*bad","\"v1\"\r\nX-Test: ok","")){
            check(new WebDAV().run(FILE,AUTH,tag,box).status==0);
        }
        check(new WebDAV().run(FILE,AUTH,"*","raw text").status==0);
        check(new WebDAV().run(FILE,AUTH,"*",box).status==201);
        check(new WebDAV().run(FILE,AUTH,"*",box).status==412);
        WebDAV.Reply first=new WebDAV().run(FILE,AUTH,"","");
        check(first.status==200&&first.box.equals(box)&&first.tag.equals("\"v1\""));
        check(new WebDAV().run(FILE,AUTH,first.tag,"").status==304);
        check(new WebDAV().run(FILE,AUTH,"\"v0\"","").box.equals(box));
        check(new WebDAV().run(FILE,AUTH,"*","").status==0);
        check(new WebDAV().run(FILE,AUTH,"W/\"v1\"","").status==0);
        check(new WebDAV().run(FILE,AUTH,first.tag,box).status==204);
        check(new WebDAV().run(FILE,AUTH,first.tag,box).status==412);
        String huge=box.substring(0,box.lastIndexOf(':')+2)+
            Base64.getEncoder().encodeToString(new byte[1_800_016])+"\"}";
        check(WebDAV.validEnvelope(huge));
        check(!WebDAV.validEnvelope(huge.replace("\"}","AAAA\"}")));
        check(new WebDAV().run(FILE,"bm90Omhp","", "").status==401);
        oversize=true;check(new WebDAV().run(FILE,AUTH,"","").status==413);
        oversize=false;remote=new byte[2_700_001];check(new WebDAV().run(FILE,AUTH,"","").status==413);
        WebDAV stopped=new WebDAV();stopped.cancel();check(stopped.run(FILE,AUTH,"\"v2\"",box).status==0);
        check(writes==2);
        System.out.println("OK Android HTTPS adapter, conditional writes, size bounds and cancellation");
    }
}
