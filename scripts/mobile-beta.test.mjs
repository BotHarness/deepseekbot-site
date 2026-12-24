import assert from 'node:assert/strict';
import test from 'node:test';
import {
  ANDROID_APK_URL,
  GOOGLE_PLAY_URL,
  mobileInstallEvent,
  TESTFLIGHT_URL,
} from '../src/mobileBeta.ts';
import { setupPrompt } from '../src/setupPrompt.ts';
import { DESKTOP_PACKAGE, DSH_VERSION } from '../src/installRelease.ts';
import { COMMUNITY_LINKS, QQ_GROUP } from '../src/communityLinks.ts';

test('mobile install clicks identify platform and placement without URL query or user data', () => {
  for (const placement of ['hero', 'install']) {
    assert.deepEqual(
      mobileInstallEvent(new URL(TESTFLIGHT_URL + '?email=private@example.invalid'), placement),
      ['mobile_beta:install_link_click', { platform: 'ios', destination: 'testflight', placement }],
    );
    assert.deepEqual(
      mobileInstallEvent(new URL(GOOGLE_PLAY_URL + '&email=private@example.invalid'), placement),
      [
        'mobile_beta:install_link_click',
        { platform: 'android', destination: 'google_play', placement },
      ],
    );
    assert.deepEqual(mobileInstallEvent(new URL(ANDROID_APK_URL), placement), [
      'mobile_beta:install_link_click',
      { platform: 'android', destination: 'apk', placement },
    ]);
  }
});

test('unrelated and lookalike links cannot count as a Tobs installation click', () => {
  for (const url of [
    'https://testflight.apple.com.evil.invalid/join/sA9EznXr',
    'http://testflight.apple.com/join/sA9EznXr',
    'https://testflight.apple.com/join/another',
    'https://play.google.com.evil.invalid/store/apps/details?id=app.deepseekbot.mobile',
    'http://play.google.com/store/apps/details?id=app.deepseekbot.mobile',
    'https://play.google.com/store/apps/details?id=other.app',
    'https://play.google.com/store/apps/details',
    'https://play.google.com/store/apps?id=app.deepseekbot.mobile',
    GOOGLE_PLAY_URL + '&id=other.app',
    'https://download.tobs.app.evil.invalid/android/tobs.apk',
    'https://download.tobs.app/android/other.apk',
    'https://discord.gg/aEB2Ayhu7B',
  ])
    assert.equal(mobileInstallEvent(new URL(url), 'install'), null);
});

test('both setup prompts target the published package and desktop-owned Profile', () => {
  for (const lang of ['zh', 'en']) {
    const prompt = setupPrompt(lang);
    assert.ok(prompt.includes(DESKTOP_PACKAGE));
    assert.ok(prompt.includes(DSH_VERSION));
    assert.match(prompt, /需要 Tobs 1\.8\.1 或以上|needs Tobs 1\.8\.1 or later/);
    assert.ok(prompt.includes(`plugin --profile desktop add ${DESKTOP_PACKAGE}`));
    assert.ok(prompt.includes('runtime/cli/bin/dsh'));
    assert.doesNotMatch(
      prompt,
      /npm\s+(?:i|install)\s+-g|plugin --profile web add|@latest|curl[^\n]*\|\s*(?:sh|bash)/,
    );
    assert.ok(prompt.includes(`https://tobs.app/${lang === 'en' ? 'en/' : ''}docs/installation/`));
  }
});

test('localized prompts distinguish permission, verification and optional follow-ups', () => {
  const zh = setupPrompt('zh'),
    en = setupPrompt('en');
  assert.match(zh, /没有时请给我清楚的手动步骤/);
  assert.match(zh, /先询问我是否安装/);
  assert.match(zh, /不绕过系统签名或安全提示/);
  assert.match(zh, /本轮不以它们作为安装完成条件/);
  assert.match(en, /do not claim to have executed/);
  assert.match(en, /ask whether I want to install/);
  assert.match(en, /outside this installation completion criterion/);
  assert.match(en, /ordinary npm dsh CLI cannot manage the Desktop Profile/);
});

test('mobile follow-up is opt-in and supplies TestFlight, Google Play and pairing paths', () => {
  for (const lang of ['zh', 'en']) {
    const prompt = setupPrompt(lang);
    assert.ok(prompt.includes(TESTFLIGHT_URL));
    assert.ok(prompt.includes(GOOGLE_PLAY_URL));
    assert.ok(prompt.includes(ANDROID_APK_URL));
    assert.doesNotMatch(prompt, /Google Play 审核|Google Play review/);
    assert.ok(prompt.includes(COMMUNITY_LINKS.discord));
    assert.ok(prompt.includes(QQ_GROUP));
    assert.ok(
      prompt.includes(`https://tobs.app/${lang === 'en' ? 'en/' : ''}docs/mobile-pairing/`),
    );
    assert.ok(prompt.includes('Google Play'));
    assert.ok(prompt.includes('Connect'));
    assert.ok(prompt.includes('Tailscale'));
    assert.doesNotMatch(prompt, /Google Play 邮箱|Google Play email/);
    const desktopComplete = prompt.search(/^5\. /m);
    const mobileFollowUp = prompt.search(/^6\. /m);
    assert.ok(desktopComplete >= 0);
    assert.ok(mobileFollowUp > desktopComplete);
  }
  assert.match(setupPrompt('en'), /If I decline, stop after desktop setup/);
  assert.match(setupPrompt('en'), /wait for my explicit permission/);
  assert.match(setupPrompt('en'), /Do not claim to have sent an invitation/);
  assert.match(setupPrompt('zh'), /如果不需要，在桌面安装完成处结束/);
  assert.match(setupPrompt('zh'), /等我明确同意/);
  assert.match(setupPrompt('zh'), /不要声称自己已经发送邀请/);
});
