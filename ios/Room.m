// Liudeng for iPhone and iPad. The only outbound bridge accepts an encrypted backup.
#import <UIKit/UIKit.h>
#import <WebKit/WebKit.h>

@interface RoomController : UIViewController<WKNavigationDelegate, WKScriptMessageHandlerWithReply>
@property(nonatomic,strong) WKWebView *web;
@property(nonatomic,strong) NSURL *page;
@property(nonatomic,strong) UIView *shield;
@end

@implementation RoomController
- (void)viewDidLoad {
    [super viewDidLoad];
    self.view.backgroundColor = [UIColor colorWithRed:0.08 green:0.12 blue:0.21 alpha:1];
    WKWebViewConfiguration *cfg = [WKWebViewConfiguration new];
    [cfg.userContentController addScriptMessageHandlerWithReply:self
        contentWorld:WKContentWorld.pageWorld name:@"ldBackup"];
    self.web = [[WKWebView alloc] initWithFrame:self.view.bounds configuration:cfg];
    self.web.navigationDelegate = self;
    self.web.scrollView.contentInsetAdjustmentBehavior = UIScrollViewContentInsetAdjustmentNever;
    self.web.scrollView.bounces = NO;
    self.web.allowsLinkPreview = NO;
    self.web.opaque = NO;
    self.web.backgroundColor = self.view.backgroundColor;
    [self.view addSubview:self.web];
    self.shield = [[UIView alloc] initWithFrame:self.view.bounds];
    self.shield.backgroundColor = self.view.backgroundColor;
    self.shield.hidden = YES;
    [self.view addSubview:self.shield];
    self.page = [NSBundle.mainBundle URLForResource:@"Room" withExtension:@"html"];
    [self.web loadFileURL:self.page allowingReadAccessToURL:self.page];
}
- (UIStatusBarStyle)preferredStatusBarStyle { return UIStatusBarStyleLightContent; }
- (void)viewDidLayoutSubviews {
    [super viewDidLayoutSubviews];
    self.shield.frame = self.view.bounds;
    CGRect frame = self.view.safeAreaLayoutGuide.layoutFrame;
    CGFloat top = self.view.keyboardLayoutGuide.layoutFrame.origin.y;
    if (top > frame.origin.y && top < frame.origin.y + frame.size.height) frame.size.height = top - frame.origin.y;
    self.web.frame = frame;
}
- (void)webView:(WKWebView *)view decidePolicyForNavigationAction:(WKNavigationAction *)action
 decisionHandler:(void (^)(WKNavigationActionPolicy))decide {
    BOOL local = action.targetFrame.isMainFrame && [action.request.URL isEqual:self.page];
    decide(local ? WKNavigationActionPolicyAllow : WKNavigationActionPolicyCancel);
}
- (void)webViewWebContentProcessDidTerminate:(WKWebView *)web {
    [web loadFileURL:self.page allowingReadAccessToURL:self.page];
}
- (void)userContentController:(WKUserContentController *)controller
      didReceiveScriptMessage:(WKScriptMessage *)message
                 replyHandler:(void (^)(id, NSString *))reply {
    if (message.webView != self.web || self.presentedViewController || !message.frameInfo.isMainFrame ||
        ![message.frameInfo.request.URL isEqual:self.page] || ![message.body isKindOfClass:NSString.class]) {
        reply(nil, @"Unavailable"); return;
    }
    NSData *payload = [(NSString *)message.body dataUsingEncoding:NSUTF8StringEncoding];
    if (payload.length > 2700000) { reply(nil, @"Invalid backup"); return; }
    NSDictionary *obj = [NSJSONSerialization JSONObjectWithData:payload options:0 error:NULL];
    if (![obj isKindOfClass:NSDictionary.class] || obj.count!=4 || ![obj[@"format"] isEqual:@"liudeng-1"]) {
        reply(nil, @"Invalid backup"); return;
    }
    for (NSString *key in @[@"salt",@"iv",@"data"]) {
        if (![obj[key] isKindOfClass:NSString.class] || [obj[key] length]==0) {
            reply(nil, @"Invalid backup"); return;
        }
    }
    NSString *name = [NSString stringWithFormat:@"Liudeng-%@.liudeng",NSUUID.UUID.UUIDString];
    NSURL *url = [NSURL fileURLWithPath:[NSTemporaryDirectory() stringByAppendingPathComponent:name]];
    if (![payload writeToURL:url options:NSDataWritingAtomic|NSDataWritingFileProtectionComplete error:NULL]) {
        reply(nil, @"Could not prepare file"); return;
    }
    UIActivityViewController *share = [[UIActivityViewController alloc]
        initWithActivityItems:@[url] applicationActivities:nil];
    share.popoverPresentationController.sourceView = self.view;
    CGRect bounds = self.view.bounds;
    share.popoverPresentationController.sourceRect = CGRectMake(bounds.size.width/2, bounds.size.height/2, 1, 1);
    share.completionWithItemsHandler = ^(UIActivityType t, BOOL done, NSArray *items, NSError *error) {
        [NSFileManager.defaultManager removeItemAtURL:url error:NULL];
        if (error) reply(nil, @"Export failed"); else reply(done ? @"saved" : @"cancel", nil);
    };
    [self presentViewController:share animated:YES completion:nil];
}
@end

@interface RoomScene : UIResponder <UIWindowSceneDelegate>
@property(nonatomic,strong) UIWindow *window;
@property(nonatomic,strong) RoomController *room;
@end
@implementation RoomScene
- (void)scene:(UIScene *)scene willConnectToSession:(UISceneSession *)session options:(UISceneConnectionOptions *)options {
    self.window = [[UIWindow alloc] initWithWindowScene:(UIWindowScene *)scene];
    self.room = [RoomController new];
    self.window.rootViewController = self.room;
    [self.window makeKeyAndVisible];
}
- (void)sceneWillResignActive:(UIScene *)scene {
    self.room.shield.hidden = NO;
    [self.room.web evaluateJavaScript:@"window.roomPause?.()" completionHandler:nil];
}
- (void)sceneDidBecomeActive:(UIScene *)scene {
    self.room.shield.hidden = YES;
    [self.room.web evaluateJavaScript:@"window.roomResume?.()" completionHandler:nil];
}
- (void)sceneDidDisconnect:(UIScene *)scene {
    [self.room.web.configuration.userContentController removeScriptMessageHandlerForName:@"ldBackup"
        contentWorld:WKContentWorld.pageWorld];
}
@end
@interface RoomApp : UIResponder <UIApplicationDelegate>
@end
@implementation RoomApp
@end
int main(int argc,char **argv) {
    @autoreleasepool { return UIApplicationMain(argc,argv,nil,NSStringFromClass(RoomApp.class)); }
}
