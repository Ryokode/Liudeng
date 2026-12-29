package app.liudeng.room;

import java.io.*;
import java.net.URI;
import java.nio.charset.StandardCharsets;
import java.util.Base64;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import javax.net.ssl.HttpsURLConnection;

// A request has one owner. The UI can revoke it on pause or user cancellation.
// Use the platform TLS defaults, explicit Basic auth and no redirect following.
final class WebDAV {
    static final int LIMIT=2_700_000;
    private static final Pattern ENVELOPE=Pattern.compile(
        "\\{\"format\":\"liudeng-1\",\"salt\":\"([a-zA-Z0-9+/=]{24})\",\"iv\":\"([a-zA-Z0-9+/]{16})\",\"data\":\"([a-zA-Z0-9+/=]++)\"\\}");
    private volatile HttpsURLConnection connection;
    private volatile boolean stopped;
    static final class Reply {
        final int status;
        final String box,tag;
        Reply(int status){this(status,"","");}
        Reply(int status,String box,String tag){this.status=status;this.box=box;this.tag=tag;}
    }

    static boolean validEnvelope(String box){
        if(box.length()>LIMIT)return false;
        Matcher m=ENVELOPE.matcher(box);
        if(!m.matches())return false;
        Base64.Decoder decode=Base64.getDecoder();
        try{
            int size=decode.decode(m.group(3)).length;
            return decode.decode(m.group(1)).length==16 && decode.decode(m.group(2)).length==12 &&
                   size>=18 && size<=1_800_016;
        }catch(IllegalArgumentException ignored){return false;}
    }
    static URI validate(String address,String auth,String match,String box) throws IOException {
        if(address==null||address.length()>2048||auth==null||auth.length()>4096||
            !auth.matches("[A-Za-z0-9+/]+={0,2}")||match==null||box==null)
            throw new IOException();
        boolean strong=match.matches("\"[\\x21\\x23-\\x7e]{1,254}\"");
        if(box.isEmpty()?!(match.isEmpty()||strong):!((strong||"*".equals(match))&&validEnvelope(box)))
            throw new IOException();
        URI uri=URI.create(address);
        if(!"https".equals(uri.getScheme())||uri.getHost()==null||uri.getUserInfo()!=null||
            uri.getQuery()!=null||uri.getFragment()!=null||!uri.getPath().endsWith("/Liudeng-Sync.liudeng")||
            uri.getPath().contains("/../")||uri.getPath().contains("/./")||uri.getPath().contains("\\"))throw new IOException();
        return uri;
    }
    void cancel(){
        stopped=true;
        HttpsURLConnection active=connection;
        // Closing an in-flight response can block. Never do that on the UI
        // thread that masks this window and handles activity lifecycle events.
        if(active!=null)new Thread(active::disconnect,"Liudeng-WebDAV-close").start();
    }
    Reply run(String url,String auth,String match,String box){
        try{
            URI target=validate(url,auth,match,box);
            return exchange((HttpsURLConnection)target.toURL().openConnection(),auth,match,box);
        }catch(Exception ignored){return new Reply(0);}
    }
    Reply exchange(HttpsURLConnection client,String auth,String match,String box) throws IOException {
        connection=client;
        try{
            if(stopped)return new Reply(0);
            client.setInstanceFollowRedirects(false);
            client.setUseCaches(false);
            client.setConnectTimeout(12000);client.setReadTimeout(18000);
            client.setRequestProperty("Authorization","Basic "+auth);
            client.setRequestProperty("Accept-Encoding","identity");
            client.setRequestProperty("Cache-Control","no-store");
            if(box.isEmpty()){
                if(!match.isEmpty())client.setRequestProperty("If-None-Match",match);
            }else{
                byte[] encrypted=box.getBytes(StandardCharsets.US_ASCII);
                client.setRequestMethod("PUT");client.setDoOutput(true);
                client.setRequestProperty("Content-Type","application/octet-stream");
                client.setRequestProperty("*".equals(match)?"If-None-Match":"If-Match",match);
                client.setFixedLengthStreamingMode(encrypted.length);
                if(stopped)return new Reply(0);
                try(OutputStream stream=client.getOutputStream()){
                    if(stopped)return new Reply(0);
                    stream.write(encrypted);
                }
            }
            if(stopped)return new Reply(0);
            int status=client.getResponseCode();
            if(!box.isEmpty()||status!=200)return new Reply(status);
            if(client.getContentLengthLong()>LIMIT)return new Reply(413);
            String tag=client.getHeaderField("ETag");
            if(tag==null||tag.length()>256)tag="";
            try(InputStream in=client.getInputStream();ByteArrayOutputStream data=new ByteArrayOutputStream()){
                byte[] buf=new byte[16384];
                for(int n;(n=in.read(buf))!=-1;){
                    if(stopped)return new Reply(0);
                    if(n>LIMIT-data.size())return new Reply(413);
                    data.write(buf,0,n);
                }
                return new Reply(status,data.toString("UTF-8"),tag);
            }
        }finally{connection=null;client.disconnect();}
    }
}
