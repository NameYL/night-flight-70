// Optional macOS acceptance check using Core Image on an actual browser screenshot.
#import <Foundation/Foundation.h>
#import <CoreImage/CoreImage.h>
int main(int argc, const char **argv) {
  if(argc < 2) return 2;
  @autoreleasepool {
    CIDetector *reader=[CIDetector detectorOfType:CIDetectorTypeQRCode context:nil options:@{CIDetectorAccuracy:CIDetectorAccuracyHigh}];
    CIImage *frame=[CIImage imageWithContentsOfURL:[NSURL fileURLWithPath:[NSString stringWithUTF8String:argv[1]]]];
    CIQRCodeFeature *code=(CIQRCodeFeature *)[[reader featuresInImage:frame] firstObject];
    NSString *url=code.messageString;
    if(!url || ![url hasPrefix:@"http://127.0.0.1:"] || ![url containsString:@"/nf70/"] || ![url hasSuffix:@"/"]) return 1;
    if(argc>2 && ![url isEqualToString:[NSString stringWithUTF8String:argv[2]]]) return 1;
    puts("Core Image decoded the local invitation.");
  }
  return 0;
}
