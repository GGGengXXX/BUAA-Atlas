// 从 campus-foliage-3to2.js 提取的共享着色段，来源、许可及适配说明见 ../NOTICE.md。
import { CAMPUS_3TO2_UNIFORMS } from "../art-engine/campus-uniforms.js";

const GLSL_VERTEX_COMMON_STATIC = /* glsl */ `
uniform float uStyleMix;
varying vec3 vWPos3to2;
varying vec3 vWNorm3to2;
varying vec3 vLPos3to2;
varying vec2 vUv3to2;
`;

const VERTEX_PASS_STATIC = /* glsl */ `
#include <worldpos_vertex>
vec4 c32Wp = vec4( transformed, 1.0 );
vec3 c32Wn = objectNormal;
#ifdef USE_INSTANCING
  c32Wp = instanceMatrix * c32Wp;
  c32Wn = mat3( instanceMatrix ) * c32Wn;
#endif
c32Wp = modelMatrix * c32Wp;
vWPos3to2 = c32Wp.xyz;
vWNorm3to2 = inverseTransformDirection(transformedNormal, viewMatrix);
vLPos3to2 = position;
vUv3to2 = uv;
`;

const GLSL_FRAG_COMMON = /* glsl */ `
uniform float uStyleMix;
uniform vec3  uSunDir;
uniform vec3  uSunTint;
uniform float uDayFactor;
uniform float uSunsetFactor;
uniform float uCamFocusDist;
uniform float uSnowAmount;

varying vec3 vWPos3to2;
varying vec3 vWNorm3to2;
varying vec3 vLPos3to2;
varying vec2 vUv3to2;

float c32Hash3(vec3 p) {
  p = fract(p * vec3(0.1031, 0.1030, 0.0973));
  p += dot(p, p.yxz + 33.33);
  return fract((p.x + p.y) * p.z);
}

float c32Noise3(vec3 x) {
  vec3 i = floor(x);
  vec3 f = fract(x);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(
      mix(c32Hash3(i + vec3(0.0, 0.0, 0.0)), c32Hash3(i + vec3(1.0, 0.0, 0.0)), f.x),
      mix(c32Hash3(i + vec3(0.0, 1.0, 0.0)), c32Hash3(i + vec3(1.0, 1.0, 0.0)), f.x),
      f.y
    ),
    mix(
      mix(c32Hash3(i + vec3(0.0, 0.0, 1.0)), c32Hash3(i + vec3(1.0, 0.0, 1.0)), f.x),
      mix(c32Hash3(i + vec3(0.0, 1.0, 1.0)), c32Hash3(i + vec3(1.0, 1.0, 1.0)), f.x),
      f.y
    ),
    f.z
  );
}

float c32Hash2(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

float c32Noise2(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  float a = c32Hash2(i);
  float b = c32Hash2(i + vec2(1.0, 0.0));
  float c = c32Hash2(i + vec2(0.0, 1.0));
  float d = c32Hash2(i + vec2(1.0, 1.0));
  return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
}

// 抗闪烁一维列相干手绘锯齿（带屏幕像素导数平滑插值 + 严格奈奎斯特提前归零淡出）
float c32SmoothCol1D(float u, float seedY, float dU) {
  float us = u - 0.5;
  float c0 = floor(us);
  float f = fract(us);
  float edge = clamp(dU * 0.95, 0.22, 0.50);
  float t = smoothstep(0.5 - edge, 0.5 + edge, f);
  float h0 = c32Hash2(vec2(c0, seedY));
  float h1 = c32Hash2(vec2(c0 + 1.0, seedY));
  float nyq = 1.0 - smoothstep(0.14, 0.34, dU);
  return (mix(h0, h1, t) - 0.5) * nyq;
}

// 抗混叠手绘竖向短笔触（单元格内零越界 + 屏幕导数抗锯齿 + 提前在 2.5px 下限平滑淡出零闪烁）
float c32StrokeAA(vec2 fracPos, float jx, float jy, float lenY, float halfW, float dCellX, float dCellY) {
  float ax = min(max(dCellX * 1.10, 0.065), 0.185);
  float ay = min(max(dCellY * 1.10, 0.065), 0.145);
  float mx = 1.0 - smoothstep(max(0.0, halfW - ax), halfW + ax, abs(fracPos.x - jx));
  float my = smoothstep(jy - ay, jy + ay, fracPos.y) * (1.0 - smoothstep(jy + lenY - ay, jy + lenY + ay, fracPos.y));
  float nyqX = 1.0 - smoothstep(0.09, 0.22, dCellX);
  float nyqY = 1.0 - smoothstep(0.18, 0.42, dCellY);
  return mx * my * nyqX * nyqY;
}

uniform sampler2D uLawnWear;
uniform vec4 uLawnWearBounds;
vec3 c32LawnLit(vec3 albedo, vec2 xz) {
  float pA = c32Noise2(xz * 0.055);
  float pB = c32Noise2(xz * 0.13 + vec2(17.0, 3.0));
  float pv = pA * 0.65 + pB * 0.35;
  vec3 cool = albedo * vec3(0.86, 0.97, 0.90);
  vec3 mid  = albedo * vec3(0.95, 0.99, 0.82);
  vec3 warm = albedo * vec3(1.04, 1.03, 0.74) + vec3(0.010, 0.008, 0.0);
  vec3 c = mix(cool, mid, smoothstep(0.385, 0.415, pv));
  c = mix(c, warm, smoothstep(0.585, 0.615, pv));
  vec2 wuv = (xz - uLawnWearBounds.xy) * uLawnWearBounds.zw;
  if (wuv.x > 0.0 && wuv.y > 0.0 && wuv.x < 1.0 && wuv.y < 1.0) {
    float wear = texture2D(uLawnWear, wuv).r;
    float n = c32Noise2(xz * 1.3 + vec2(5.0, 9.0));
    float wearAmt = smoothstep(1.02, 1.10, wear * 0.9 + n * 0.5);
    c = mix(c, albedo * vec3(1.10, 1.00, 0.64) + vec3(0.020, 0.012, 0.0), wearAmt);
  }
  return c;
}
`;

// 1) 大块/条形修剪绿篱统一水彩手绘着色
const UNIFIED_SHRUB_FRAGMENT_BLOCK = /* glsl */ `
vec3 outgoingLight = totalDiffuse + totalSpecular + totalEmissiveRadiance;
if ( uStyleMix > 0.01 ) {
  vec3 wn = normalize( vWNorm3to2 );
  vec3 albedo = max( diffuseColor.rgb, vec3( 0.012 ) );

  float rawNdl = dot( wn, uSunDir );
  float baseLuma = max( 0.015, dot( albedo, vec3( 0.299, 0.587, 0.114 ) ) );
  float directLuma = dot( reflectedLight.directDiffuse, vec3( 0.299, 0.587, 0.114 ) );
  float expectedDirect = max( 0.0, rawNdl ) * baseLuma * 0.58 * max( 0.25, uDayFactor );
  float castVis = rawNdl > 0.08 ? clamp( directLuma / max( 0.002, expectedDirect ), 0.0, 1.0 ) : 0.0;
  float inLit = smoothstep( 0.20, 0.58, castVis ) * smoothstep( -0.10, 0.30, rawNdl );

  // 吉卜力水彩常青绿篱色阶：纯粹清润翡翠主亮顶(H_HI) + 手绘绿叶过渡(H_LIT) + 透气天青暗体(H_SHD)（彻底去除违和浅色大波纹！）
  const vec3 H_HI   = vec3( 0.215, 0.520, 0.172 ); // 饱满清爽吉卜力翡翠主亮顶（与黄绿草坪清爽分离、与图 1/树冠完全同源）
  const vec3 H_LIT  = vec3( 0.095, 0.340, 0.168 ); // 清雅手绘翠绿垂挂锯齿过渡带 / 清晰竖向手绘叶线
  const vec3 H_SHD  = vec3( 0.038, 0.185, 0.180 ); // 透气吉卜力天青水彩暗体（与图 1 灌木、乔木暗腹及草坪树影同源）
  const vec3 H_DEEP = vec3( 0.024, 0.128, 0.148 ); // 沉稳森青贴地基脚影

  vec2 rotXZ = vec2( vWPos3to2.x * 0.866 - vWPos3to2.z * 0.5, vWPos3to2.x * 0.5 + vWPos3to2.z * 0.866 );
  float pv = c32Noise2( rotXZ * 0.36 ) * 0.62 + c32Noise2( rotXZ * 0.82 + vec2( 13.7, 5.3 ) ) * 0.38;
  float hWpp = max( length( dFdx( vWPos3to2 ) ), length( dFdy( vWPos3to2 ) ) );
  float hBrushFade = 1.0 - smoothstep( 0.080, 0.190, hWpp );
  float hStrokeAA = clamp( 0.055 + hWpp * 0.90, 0.055, 0.22 );

  vec3 toonCol;
  if ( wn.y > 0.55 ) {
    // 顶面：清爽翡翠顶 + 粗犷厚涂大色块笔触微韵（0 闪烁）
    const vec3 H_EMERALD = vec3( 0.118, 0.432, 0.178 );
    float topDab = c32Noise2( rotXZ * 1.45 + vec2( 4.2, 8.9 ) );
    vec3 topLit = mix( H_HI, H_EMERALD, smoothstep( 0.58 - hStrokeAA, 0.58 + hStrokeAA, pv * 0.55 + topDab * 0.45 ) * 0.36 * hBrushFade );
    vec3 topShd = mix( H_DEEP, H_SHD, 0.45 + 0.55 * pv );
    toonCol = mix( topShd, topLit, smoothstep( 0.26, 0.54, castVis ) );
    if ( uSnowAmount > 0.01 ) {
      float hSnow = smoothstep( 0.10, 0.48, pv * 0.68 + 0.36 ) * uSnowAmount * 0.97;
      vec3 snCol = mix( vec3( 0.76, 0.78, 0.98 ), vec3( 1.00, 0.985, 0.935 ), smoothstep( 0.26, 0.54, castVis ) );
      toonCol = mix( toonCol, snCol, hSnow );
    }
  } else {
    // 竖直侧壁：粗犷宽大垂挂水彩檐带 + 暗部粗竖笔触（还原参考图厚涂大笔触，绝无 1px 细针噪点！）
    float hFrac = clamp( vUv3to2.y, 0.0, 1.0 );
    float drapeRib = c32Noise2( rotXZ * 2.05 + vec2( 3.1, 7.7 ) ) * 0.64 + c32Noise2( rotXZ * 3.15 + vec2( 9.4, 1.8 ) ) * 0.36;
    float softWave = ( drapeRib - 0.5 ) * 0.36 * hBrushFade;
    float hAA = clamp( 0.036 + hWpp * 0.58, 0.036, 0.15 );

    float litTopMask = smoothstep( 0.70 - hAA, 0.70 + hAA, hFrac + softWave );
    float litMidMask = smoothstep( 0.40 - hAA, 0.40 + hAA, hFrac + softWave * 0.92 );
    float sideBar = smoothstep( 0.58 - hStrokeAA * 0.8, 0.58 + hStrokeAA * 0.8, c32Noise3( vec3( rotXZ.x * 2.65, vWPos3to2.y * 0.45, rotXZ.y * 2.65 ) + vec3( 5.7, 2.3, 8.1 ) ) )
                  * smoothstep( 0.06, 0.22, hFrac ) * ( 1.0 - smoothstep( 0.58, 0.78, hFrac ) ) * hBrushFade;

    vec3 sideLitBase = mix( H_DEEP, mix( H_SHD, H_LIT, 0.34 ), smoothstep( 0.0, 0.38, hFrac ) );
    sideLitBase = mix( sideLitBase, H_LIT, sideBar * 0.84 );
    vec3 sideLit = mix( sideLitBase, H_LIT, litMidMask );
    sideLit = mix( sideLit, H_HI, litTopMask );

    float shdTopMask = smoothstep( 0.70 - hAA, 0.70 + hAA, hFrac + softWave );
    vec3 sideShd = mix( H_DEEP, H_SHD, smoothstep( 0.0, 0.34, hFrac ) );
    sideShd = mix( sideShd, H_LIT, max( shdTopMask * 0.90, sideBar * 0.76 ) );

    toonCol = mix( sideShd, sideLit, inLit );
    if ( uSnowAmount > 0.01 ) {
      float lipM = smoothstep( 0.62 - hAA, 0.76 + hAA, hFrac + softWave * 0.65 ) * uSnowAmount * 0.95;
      vec3 snLip = mix( vec3( 0.75, 0.77, 0.97 ), vec3( 1.00, 0.985, 0.935 ), inLit );
      toonCol = mix( toonCol, snLip, lipM );
    }
  }

  // 艺术补色光影与近淡远深规律：受光面承接暖阳，阴影面独立承接天蓝/靛紫补色（黄昏绝不被橙光染脏！）
  float shFar = smoothstep( -26.0, 48.0, vViewPosition.z - uCamFocusDist );
  float litWeight = wn.y > 0.55 ? smoothstep( 0.26, 0.54, castVis ) : inLit;
  vec3 dayLitMod = mix( vec3( 1.02, 1.01, 0.96 ), mix( vec3( 1.0 ), uSunTint * 1.15, 0.62 ), uSunsetFactor );
  vec3 dayShdNear = mix( vec3( 0.94, 1.04, 1.16 ), vec3( 0.80, 0.88, 1.24 ), uSunsetFactor );
  vec3 dayShdFar  = mix( vec3( 0.72, 0.82, 1.14 ), vec3( 0.56, 0.64, 1.16 ), uSunsetFactor );
  vec3 dayShdMod  = mix( dayShdNear, dayShdFar, shFar );
  vec3 envMod = mix( vec3( 0.175, 0.235, 0.395 ), mix( dayShdMod, dayLitMod, litWeight ), uDayFactor );
  vec3 outShrub = toonCol * envMod;
  // 明暗交界补色微晕（雪天绿篱顶檐额外带淡薰衣草紫与浅暖黄边缘光）
  float rimTerm = 4.0 * litWeight * ( 1.0 - litWeight );
  outShrub += mix( vec3( 0.012, 0.008, 0.016 ), vec3( 0.032, 0.014, 0.024 ), uSunsetFactor ) * rimTerm * uDayFactor;
  if ( uSnowAmount > 0.01 ) {
    outShrub += ( vec3( 0.052, 0.022, 0.084 ) * rimTerm + vec3( 0.030, 0.024, 0.002 ) * litWeight * smoothstep( 0.4, 0.9, wn.y ) ) * uSnowAmount * uDayFactor;
  }
  vec3 shN = normalize( normal );
  #if NUM_POINT_LIGHTS > 0
    IncidentLight shPl;
    vec3 shPacc = vec3( 0.0 );
    float shPn = 0.0;
    #pragma unroll_loop_start
    for ( int i = 0; i < NUM_POINT_LIGHTS; i ++ ) {
      getPointLightInfo( pointLights[ i ], -vViewPosition, shPl );
      shPn = max( 0.0, dot( shN, shPl.direction ) );
      shPacc += shPl.color * ( shPn > 1e-4 ? ( 0.72 * pow( shPn, 0.72 ) ) : 0.0 );
    }
    #pragma unroll_loop_end
    outShrub += H_HI * RECIPROCAL_PI * shPacc;
  #endif
  #if NUM_SPOT_LIGHTS > 0
    IncidentLight shSl;
    vec3 shSacc = vec3( 0.0 );
    float shSn = 0.0;
    #pragma unroll_loop_start
    for ( int i = 0; i < NUM_SPOT_LIGHTS; i ++ ) {
      getSpotLightInfo( spotLights[ i ], -vViewPosition, shSl );
      shSn = max( 0.0, dot( shN, shSl.direction ) );
      shSacc += shSl.color * ( shSn > 1e-4 ? ( 0.75 * pow( shSn, 0.72 ) ) : 0.0 );
    }
    #pragma unroll_loop_end
    outShrub += H_HI * RECIPROCAL_PI * shSacc;
  #endif
  outgoingLight = mix( outgoingLight, outShrub, uStyleMix );
}
`;

// 1a) 红叶石楠 / 暗紫观叶灌木水彩三色手绘着色（与全校水彩灌木及 autumn_coral 梅紫暗腹同源，告别死板暗褐泥球）
const PHOTINIA_SHRUB_FRAGMENT_BLOCK = /* glsl */ `
vec3 outgoingLight = totalDiffuse + totalSpecular + totalEmissiveRadiance;
if ( uStyleMix > 0.01 ) {
  vec3 wn = normalize( vWNorm3to2 );
  vec3 albedo = max( diffuseColor.rgb, vec3( 0.012 ) );
  float rawNdl = dot( wn, uSunDir );
  float baseLuma = max( 0.015, dot( albedo, vec3( 0.299, 0.587, 0.114 ) ) );
  float directLuma = dot( reflectedLight.directDiffuse, vec3( 0.299, 0.587, 0.114 ) );
  float expectedDirect = max( 0.0, rawNdl ) * baseLuma * 0.58 * max( 0.25, uDayFactor );
  float castVis = rawNdl > 0.08 ? clamp( directLuma / max( 0.002, expectedDirect ), 0.0, 1.0 ) : 1.0;
  float smSoft = smoothstep( 0.18, 0.72, castVis );

  const vec3 P_SUN  = vec3( 0.565, 0.180, 0.165 ); // 吉卜力晴光暖莓红块面光斑
  const vec3 P_HI   = vec3( 0.395, 0.108, 0.132 ); // 晴光水彩红叶石楠莓红顶
  const vec3 P_LIT  = vec3( 0.245, 0.065, 0.112 ); // 温润酒红梅子垂挂锯齿过渡边 + 竖笔触
  const vec3 P_SHD  = vec3( 0.118, 0.048, 0.122 ); // 透气冷梅紫水彩暗腹（与元宝枫暗腹同源！）
  const vec3 P_DEEP = vec3( 0.080, 0.034, 0.095 );

  vec3 keySun = normalize( vec3( uSunDir.x * 0.34, max( 0.91, uSunDir.y ), uSunDir.z * 0.34 ) );
  float ndl = dot( wn, keySun );
  float pWpp = max( length( dFdx( vWPos3to2 ) ), length( dFdy( vWPos3to2 ) ) );
  float pBrushFade = 1.0 - smoothstep( 0.080, 0.190, pWpp );
  float pStrokeAA = clamp( 0.055 + pWpp * 0.90, 0.055, 0.22 );
  float wash = c32Noise3( vWPos3to2 * 0.85 ) - 0.5;
  float pRib = c32Noise3( vec3( vWPos3to2.x * 2.1, vWPos3to2.y * 0.48, vWPos3to2.z * 2.1 ) + vec3( 4.1, 1.7, 6.3 ) );
  float lit = ndl * 0.76 + wn.y * 0.24 + ( pRib - 0.5 ) * 0.26 * pBrushFade + wash * 0.07;
  float pLitAA = clamp( 0.048 + pWpp * 0.65, 0.048, 0.16 );

  vec3 shdCol = mix( P_DEEP, P_SHD, 0.45 + 0.55 * clamp( vUv3to2.y, 0.0, 1.0 ) );
  float pBelly = smoothstep( 0.62 - pStrokeAA, 0.62 + pStrokeAA, pRib ) * ( 1.0 - smoothstep( 0.55, 0.82, abs( wn.y ) ) ) * pBrushFade;
  shdCol = mix( shdCol, P_LIT, pBelly * 0.68 );
  float pSpot = smoothstep( 0.52 - pStrokeAA * 0.6, 0.52 + pStrokeAA * 0.6, pRib * 0.65 + ( wash + 0.5 ) * 0.35 );
  vec3 pTopCol = mix( P_HI, P_SUN, pSpot * 0.82 );
  vec3 toonCol = mix( shdCol, P_LIT, smoothstep( 0.45 - pLitAA, 0.45 + pLitAA, lit ) );
  toonCol = mix( toonCol, pTopCol * ( 1.0 + wash * 0.06 ), smoothstep( 0.58 - pLitAA, 0.58 + pLitAA, lit ) );
  if ( uSnowAmount > 0.01 ) {
    float pSn = smoothstep( 0.24, 0.62, wn.y + wash * 0.16 ) * uSnowAmount * 0.94;
    toonCol = mix( toonCol, mix( vec3( 0.68, 0.79, 0.95 ), vec3( 0.97, 0.99, 1.00 ), smSoft ), pSn );
  }

  vec3 sunMod = mix( vec3( 0.175, 0.235, 0.395 ), mix( vec3( 1.0 ), uSunTint * 1.03, 0.38 ), uDayFactor );
  outgoingLight = mix( outgoingLight, toonCol * sunMod, uStyleMix );
}
`;

// 1b) 松柏占位与特例水彩松柏着色（与全校 evergreen_jade 青岚水彩松柏严格同源同色）
function makeSolidFoliageBlock(mode = 'cone') {
  if (mode === 'hedge' || mode === 'bush') return UNIFIED_SHRUB_FRAGMENT_BLOCK;
  return /* glsl */ `
vec3 outgoingLight = totalDiffuse + totalSpecular + totalEmissiveRadiance;
if ( uStyleMix > 0.01 ) {
  vec3 wn = normalize( vWNorm3to2 );
  vec3 albedo = max( diffuseColor.rgb, vec3( 0.012 ) );

  float rawNdl = dot( wn, uSunDir );
  float baseLuma = max( 0.015, dot( albedo, vec3( 0.299, 0.587, 0.114 ) ) );
  float directLuma = dot( reflectedLight.directDiffuse, vec3( 0.299, 0.587, 0.114 ) );
  float expectedDirect = max( 0.0, rawNdl ) * baseLuma * 0.58 * max( 0.25, uDayFactor );
  float castVis = rawNdl > 0.08 ? clamp( directLuma / max( 0.002, expectedDirect ), 0.0, 1.0 ) : 1.0;

  vec3 keyDir = normalize( vec3( uSunDir.x * 0.55, max( 0.82, uSunDir.y ), uSunDir.z * 0.55 ) );
  float ndl = dot( wn, keyDir );
  float wash = ( c32Noise3( vWPos3to2 * 0.52 ) * 0.65 + c32Noise3( vWPos3to2 * 1.15 + vec3( 7.1, 3.3, 11.5 ) ) * 0.35 ) - 0.5;
  float baseLit = clamp( ndl * 0.56 + wn.y * 0.24 + 0.24, 0.0, 1.0 );
  float t = clamp( mix( baseLit * 0.48 + 0.06, baseLit, smoothstep( 0.18, 0.72, castVis ) ) + wash * 0.14, 0.0, 1.0 );

  const vec3 cHi   = vec3( 0.128, 0.320, 0.112 );
  const vec3 cLit  = vec3( 0.052, 0.195, 0.105 );
  const vec3 cShd  = vec3( 0.018, 0.096, 0.092 );
  const vec3 cDeep = vec3( 0.009, 0.056, 0.064 );
  vec3 toonCol = mix( cDeep, cShd, smoothstep( 0.14, 0.26, t ) );
  toonCol = mix( toonCol, cLit, smoothstep( 0.42, 0.54, t ) );
  toonCol = mix( toonCol, cHi,  smoothstep( 0.70, 0.80, t ) );

  vec3 sunMod = mix( vec3( 0.175, 0.235, 0.395 ), mix( vec3( 1.0 ), uSunTint * 1.03, 0.38 ), uDayFactor );
  outgoingLight = mix( outgoingLight, toonCol * sunMod, uStyleMix );
}
`;
}

// 2) 招牌水彩树干着色（与全校梅紫棕 / 浅灰褐法桐树干完全统一）
const BARK_FRAGMENT_BLOCK = /* glsl */ `
vec3 outgoingLight = totalDiffuse + totalSpecular + totalEmissiveRadiance;
if ( uStyleMix > 0.01 ) {
  vec3 wn = normalize( vWNorm3to2 );
  vec3 albedo = max( diffuseColor.rgb, vec3( 0.015 ) );
  float bLum = dot( albedo, vec3( 0.299, 0.587, 0.114 ) );
  float isPale = smoothstep( 0.18, 0.30, bLum );
  vec3 bLit = mix( vec3( 0.165, 0.118, 0.142 ), vec3( 0.375, 0.345, 0.298 ), isPale );
  vec3 bShd = mix( vec3( 0.074, 0.056, 0.092 ), vec3( 0.182, 0.172, 0.178 ), isPale );
  float ndl = dot( wn, uSunDir );
  float lit = smoothstep( 0.06, 0.22, ndl );
  vec3 barkCol = mix( bShd, bLit, lit );

  vec3 sunMod = mix( vec3( 0.175, 0.235, 0.395 ), mix( vec3( 1.0 ), uSunTint * 1.03, 0.38 ), uDayFactor );
  outgoingLight = mix( outgoingLight, barkCol * sunMod, uStyleMix );
}
`;

// 3) 地面石板 / 园路 / 红砖低频错缝铺装着色
const PAVING_FRAGMENT_BLOCK = /* glsl */ `
vec3 outgoingLight = totalDiffuse + totalSpecular + totalEmissiveRadiance;
if ( uStyleMix > 0.01 ) {
  vec3 albedo = max( diffuseColor.rgb, vec3( 0.015 ) );
  float baseLuma = max( 0.015, dot( albedo, vec3( 0.299, 0.587, 0.114 ) ) );
  float directLuma = dot( reflectedLight.directDiffuse, vec3( 0.299, 0.587, 0.114 ) );
  float expectedDirect = max( 0.15, uSunDir.y ) * baseLuma * 0.55 * max( 0.25, uDayFactor );
  float shadowVis = clamp( directLuma / max( 0.002, expectedDirect ), 0.0, 1.0 );

  vec2 pGrid = vWPos3to2.xz * 0.72;
  pGrid.x += mod( floor( pGrid.y ), 2.0 ) * 0.48;
  float tileTone = c32Hash2( floor( pGrid ) );
  float softWear = c32Noise2( vWPos3to2.xz * 0.26 );
  float pvPxW = max( length( dFdx( vWPos3to2 ) ), length( dFdy( vWPos3to2 ) ) );
  float tileFade = 1.0 - smoothstep( 0.16, 0.45, pvPxW );
  float slabMod = 0.975 + smoothstep( 0.42, 0.48, tileTone ) * 0.025 * tileFade + ( softWear - 0.5 ) * 0.036;

  // 3) 地面石板 / 园路 / 红砖低频错缝铺装着色（融合补色艺术阴影 + 近处清透稍淡/远处深邃蓝紫渐变 + 交界暖紫微晕！）
  vec3 litStone = albedo * slabMod * mix( vec3( 1.03, 1.01, 0.95 ), vec3( 1.06, 0.97, 0.84 ), uSunsetFactor );
  float pvSnCov = 0.0;
  if ( uSnowAmount > 0.01 ) {
    float pvSnA = c32Noise2( vWPos3to2.xz * 0.062 + vec2( 3.7, 11.9 ) );
    float pvSnB = c32Noise2( vWPos3to2.xz * 0.195 + vec2( 21.3, 5.1 ) );
    float pvSnDrift = pvSnA * 0.66 + pvSnB * 0.34;
    pvSnCov = mix( 0.86, 0.98, smoothstep( 0.22, 0.68, pvSnDrift ) ) * uSnowAmount;
    vec3 pvSnowLit = mix( vec3( 0.945, 0.958, 1.00 ), vec3( 1.00, 0.988, 0.945 ), smoothstep( 0.28, 0.74, pvSnDrift ) );
    litStone = mix( litStone, pvSnowLit, pvSnCov );
  }
  float pvFar = smoothstep( -26.0, 48.0, vViewPosition.z - uCamFocusDist );
  // 宽幅阴影内手绘天蓝 ↔ 薰衣草紫柔和水彩游走（告别单调死灰平板影！）
  float pvHueDrift = c32Noise2( vWPos3to2.xz * 0.045 + vec2( 7.1, 13.3 ) );
  float pvWarmObj = clamp( ( albedo.r - albedo.b ) * 1.6, 0.0, 1.0 );
  // 白天：近处清透天青淡紫 → 远处深邃钴蓝靛紫；黄昏：近处梦幻淡薰衣草蓝 → 远处深邃暮光宝蓝靛紫！
  vec3 pvShdNearDay = mix( vec3( 0.62, 0.73, 0.95 ), vec3( 0.68, 0.69, 0.98 ), pvHueDrift * 0.55 + pvWarmObj * 0.35 );
  vec3 pvShdFarDay  = mix( vec3( 0.43, 0.53, 0.84 ), vec3( 0.49, 0.50, 0.88 ), pvHueDrift * 0.55 + pvWarmObj * 0.35 );
  vec3 pvShdNearSun = mix( vec3( 0.54, 0.60, 0.96 ), vec3( 0.66, 0.56, 0.98 ), pvHueDrift * 0.55 + pvWarmObj * 0.30 );
  vec3 pvShdFarSun  = mix( vec3( 0.33, 0.38, 0.80 ), vec3( 0.42, 0.36, 0.84 ), pvHueDrift * 0.55 + pvWarmObj * 0.30 );
  vec3 pvShdMul = mix( mix( pvShdNearDay, pvShdFarDay, pvFar ), mix( pvShdNearSun, pvShdFarSun, pvFar ), uSunsetFactor );
  vec3 pvShdAdd = mix(
    mix( vec3( 0.012, 0.022, 0.052 ), vec3( 0.010, 0.016, 0.048 ), pvFar ),
    mix( vec3( 0.024, 0.018, 0.058 ), vec3( 0.016, 0.012, 0.052 ), pvFar ),
    uSunsetFactor
  );
  vec3 shdStone = litStone * pvShdMul + pvShdAdd;
  float pvLitMask = smoothstep( 0.32, 0.58, shadowVis );
  vec3 stoneCol = mix( shdStone, litStone, pvLitMask );
  // 光影边缘印象派暖桃紫补色过渡晕 + 积雪光照边缘淡淡薰衣草紫与暖黄微光
  float pvEdge = 4.0 * pvLitMask * ( 1.0 - pvLitMask );
  stoneCol += mix( vec3( 0.016, 0.010, 0.022 ), vec3( 0.045, 0.018, 0.036 ), uSunsetFactor ) * pvEdge;
  if ( pvSnCov > 0.01 ) {
    stoneCol += ( vec3( 0.056, 0.022, 0.088 ) * pvEdge + vec3( 0.034, 0.026, 0.002 ) * pvLitMask ) * pvSnCov;
  }

  vec3 pvLitSun = mix( mix( vec3( 1.0 ), uSunTint * 1.04, 0.35 ), mix( vec3( 1.0 ), uSunTint * 1.18, 0.66 ), uSunsetFactor );
  vec3 pvDayEnv = mix( vec3( 1.0 ), pvLitSun, pvLitMask );
  vec3 sunMod = mix( vec3( 0.175, 0.235, 0.395 ), pvDayEnv, uDayFactor );
  vec3 outPave = stoneCol * sunMod;
  vec3 pvN = normalize( normal );
  #if NUM_POINT_LIGHTS > 0
    IncidentLight pvPl;
    vec3 pvPacc = vec3( 0.0 );
    float pvPn = 0.0;
    #pragma unroll_loop_start
    for ( int i = 0; i < NUM_POINT_LIGHTS; i ++ ) {
      getPointLightInfo( pointLights[ i ], -vViewPosition, pvPl );
      pvPn = max( 0.0, dot( pvN, pvPl.direction ) );
      pvPacc += pvPl.color * ( pvPn > 1e-4 ? ( 0.82 * pow( pvPn, 0.72 ) ) : 0.0 );
    }
    #pragma unroll_loop_end
    outPave += albedo * RECIPROCAL_PI * pvPacc;
  #endif
  #if NUM_SPOT_LIGHTS > 0
    IncidentLight pvSl;
    vec3 pvSacc = vec3( 0.0 );
    float pvSn = 0.0;
    #pragma unroll_loop_start
    for ( int i = 0; i < NUM_SPOT_LIGHTS; i ++ ) {
      getSpotLightInfo( spotLights[ i ], -vViewPosition, pvSl );
      pvSn = max( 0.0, dot( pvN, pvSl.direction ) );
      pvSacc += pvSl.color * ( pvSn > 1e-4 ? ( 0.85 * pow( pvSn, 0.72 ) ) : 0.0 );
    }
    #pragma unroll_loop_end
    outPave += albedo * RECIPROCAL_PI * pvSacc;
  #endif
  outgoingLight = mix( outgoingLight, outPave, uStyleMix );
}
`;

// 4) 治愈系双阶草坪（三档色斑 + 踩秃图 + 树影手绘竖线条草叶，零动态风摆开销）
const LAWN_FRAGMENT_BLOCK = /* glsl */ `
vec3 outgoingLight = totalDiffuse + totalSpecular + totalEmissiveRadiance;
if ( uStyleMix > 0.01 ) {
  vec3 albedo = max( diffuseColor.rgb, vec3( 0.012 ) );
  float baseLuma = max( 0.015, dot( albedo, vec3( 0.299, 0.587, 0.114 ) ) );
  float directLuma = dot( reflectedLight.directDiffuse, vec3( 0.299, 0.587, 0.114 ) );
  float expectedDirect = max( 0.15, uSunDir.y ) * baseLuma * 0.55 * max( 0.25, uDayFactor );
  float shadowVis = clamp( directLuma / max( 0.002, expectedDirect ), 0.0, 1.0 );

  vec3 litGrass = c32LawnLit(albedo, vWPos3to2.xz);
  // 草坪阴影补色艺术规律：近处通透碧青天蓝稍淡 → 远处深邃靛青宝蓝；黄昏化作托哈德风碧青靛紫补色，与暖金阳光形成绘画级冷暖对比！
  float lwFar = smoothstep( -26.0, 48.0, vViewPosition.z - uCamFocusDist );
  float lwDrift = c32Noise2( vWPos3to2.xz * 0.042 + vec2( 11.3, 4.7 ) );
  vec3 shdGDayNear = albedo * mix( vec3( 0.26, 0.54, 0.96 ), vec3( 0.30, 0.50, 1.02 ), lwDrift ) + vec3( 0.014, 0.048, 0.105 );
  vec3 shdGDayFar  = albedo * mix( vec3( 0.17, 0.38, 0.78 ), vec3( 0.21, 0.35, 0.84 ), lwDrift ) + vec3( 0.009, 0.028, 0.078 );
  vec3 shdGSunNear = albedo * mix( vec3( 0.20, 0.46, 0.98 ), vec3( 0.28, 0.40, 1.05 ), lwDrift ) + vec3( 0.018, 0.040, 0.112 );
  vec3 shdGSunFar  = albedo * mix( vec3( 0.12, 0.30, 0.78 ), vec3( 0.19, 0.26, 0.86 ), lwDrift ) + vec3( 0.012, 0.022, 0.082 );
  vec3 shadowGrass = mix( mix( shdGDayNear, shdGDayFar, lwFar ), mix( shdGSunNear, shdGSunFar, lwFar ), uSunsetFactor );
  vec3 midGrass = mix( shadowGrass, litGrass, 0.48 );
  float inLit = smoothstep( 0.38, 0.52, shadowVis );
  vec3 grassCol = mix( shadowGrass, litGrass, inLit );
  float lwEdge = 4.0 * inLit * ( 1.0 - inLit );
  grassCol += mix( vec3( 0.010, 0.014, 0.018 ), vec3( 0.036, 0.018, 0.028 ), uSunsetFactor ) * lwEdge;

  // 区域自然花草斑块掩码：像素风方形白黄小花块（L∞ 方形 SDF + 像素导数抗锯齿，保留清晰方形像素感且远景平滑归零防闪烁！）
  float meadowPatch = smoothstep( 0.44, 0.70, c32Noise2( vWPos3to2.xz * 0.048 + vec2( 23.1, 11.7 ) ) );
  vec2 flGrid = vWPos3to2.xz / 0.24;
  float flFw = max( fwidth( flGrid.x ), fwidth( flGrid.y ) );
  float flFade = 1.0 - smoothstep( 0.16, 0.30, flFw );
  float flMask = 0.0;
  float gSub = 0.0;
  if ( flFade > 0.01 ) {
    vec2 flCell = floor( flGrid );
    vec2 flFrac = fract( flGrid );
    float gHash = c32Hash2( flCell );
    float flDens = mix( 0.0028, 0.0155, meadowPatch );
    if ( gHash < flDens ) {
      gSub = c32Hash2( flCell + vec2( 31.7, 13.3 ) );
      vec2 flCtr = vec2( 0.38 + 0.24 * c32Hash2( flCell + vec2( 7.1, 19.3 ) ), 0.38 + 0.24 * c32Hash2( flCell + vec2( 23.9, 5.7 ) ) );
      vec2 flD = abs( flFrac - flCtr );
      float flEdge = clamp( flFw * 0.85, 0.035, 0.090 );
      flMask = ( 1.0 - smoothstep( 0.25 - flEdge, 0.25 + flEdge, max( flD.x, flD.y ) ) ) * flFade;
    }
  }

  // 树影内抗混叠手绘竖线条草叶（锚定世界坐标，旋转镜头零漂移，像素导数平滑抗锯齿彻底防闪烁）
  float shLineCov = 0.0;
  if ( inLit < 0.98 ) {
    const vec2 worldR = vec2( 0.70710678, -0.70710678 );
    const vec2 worldU = vec2( -0.70710678, -0.70710678 );
    vec2 sCoord = vec2( dot( vWPos3to2.xz, worldR ) / 0.28, dot( vWPos3to2.xz, worldU ) / 0.86 );
    float sDx = fwidth( sCoord.x );
    float sDy = fwidth( sCoord.y );
    if ( sDx < 0.36 && sDy < 0.60 ) {
      vec2 sCell = floor( sCoord );
      vec2 sFrac = fract( sCoord );
      float sHash = c32Hash2( sCell + vec2( 17.3, 5.1 ) );
      float sJx = 0.35 + 0.30 * c32Hash2( sCell + vec2( 3.9, 21.7 ) );
      float sJy = 0.14 + 0.12 * c32Hash2( sCell + vec2( 11.4, 7.2 ) );
      float sLen = 0.40 + 0.18 * c32Hash2( sCell + vec2( 29.1, 13.5 ) );
      float lean = ( sFrac.y - sJy ) * ( c32Hash2( sCell + vec2( 6.1, 41.3 ) ) - 0.5 ) * 0.10;
      float sCov = c32StrokeAA( sFrac, sJx + lean, sJy, sLen, 0.17, sDx, sDy );
      float sPatch = smoothstep( 0.22, 0.72, c32Noise2( vWPos3to2.xz * 0.22 + vec2( 4.3, 8.7 ) ) );
      float sEdgeBoost = smoothstep( 0.04, 0.42, shadowVis ) * 0.10;
      float sThr = mix( 0.76, 0.30, sPatch ) - sEdgeBoost;
      if ( sCov > 0.01 && sHash > sThr ) {
        shLineCov = sCov * ( 1.0 - inLit );
      }
    }
  }
  if ( shLineCov > 0.01 ) {
    grassCol = mix( grassCol, midGrass, shLineCov );
  }
  if ( flMask > 0.01 ) {
    vec3 litFlCol = gSub < 0.46 ? vec3( 0.95, 0.94, 0.84 )
                  : ( gSub < 0.88 ? vec3( 0.96, 0.76, 0.16 ) : vec3( 0.88, 0.44, 0.14 ) );
    vec3 shFlCol  = gSub < 0.50 ? vec3( 0.56, 0.72, 0.74 ) : vec3( 0.66, 0.54, 0.24 );
    vec3 flCol = mix( shFlCol, litFlCol, inLit );
    grassCol = mix( grassCol, flCol, flMask * ( 1.0 - uSnowAmount ) * mix( 0.55, 1.0, inLit ) * ( 1.0 - shLineCov ) );
  }
  if ( uSnowAmount > 0.01 ) {
    float lwSnA = c32Noise2( vWPos3to2.xz * 0.052 + vec2( 9.2, 4.1 ) );
    float lwSnB = c32Noise2( vWPos3to2.xz * 0.165 + vec2( 17.5, 29.3 ) );
    float lwSnVal = lwSnA * 0.65 + lwSnB * 0.35;
    float lwSnCov = mix( 0.93, 0.995, smoothstep( 0.18, 0.68, lwSnVal ) ) * uSnowAmount;
    vec3 snLit = mix( vec3( 0.955, 0.962, 1.00 ), vec3( 1.00, 0.986, 0.935 ), smoothstep( 0.26, 0.74, lwSnVal ) );
    vec3 snShdDay = mix( vec3( 0.65, 0.70, 0.96 ), vec3( 0.50, 0.54, 0.88 ), lwFar );
    vec3 snShdSun = mix( vec3( 0.64, 0.60, 0.96 ), vec3( 0.46, 0.42, 0.86 ), lwFar );
    vec3 snShd = mix( snShdDay, snShdSun, uSunsetFactor ) * ( 0.95 + 0.08 * lwSnVal );
    vec3 snGrass = mix( snShd, snLit, inLit ) + vec3( 0.058, 0.024, 0.092 ) * lwEdge + vec3( 0.032, 0.026, 0.002 ) * inLit * smoothstep( 0.42, 0.85, lwSnVal );
    grassCol = mix( grassCol, snGrass, lwSnCov );
  }

  vec3 lwLitSun = mix( mix( vec3( 1.0 ), uSunTint * 1.04, 0.36 ), mix( vec3( 1.0 ), uSunTint * 1.18, 0.66 ), uSunsetFactor );
  vec3 sunMod = mix( vec3( 0.175, 0.235, 0.395 ), mix( vec3( 1.0 ), lwLitSun, inLit ), uDayFactor );
  outgoingLight = mix( outgoingLight, grassCol * sunMod, uStyleMix );
}
`;

export function patchFoliageMaterial(mat, cacheKey, fragBlock) {
  if (!mat || !(mat.isMeshStandardMaterial || mat.isMeshLambertMaterial || mat.isMeshPhongMaterial) || mat.userData._campus3to2Patched) return false;
  mat.userData._campus3to2Patched = cacheKey;
  const prevCompile = mat.onBeforeCompile;
  const previousKey = mat.customProgramCacheKey.bind(mat);
  mat.customProgramCacheKey = () => previousKey() + "|" + cacheKey;
  mat.onBeforeCompile = (shader, renderer) => {
    if (typeof prevCompile === 'function') prevCompile.call(mat, shader, renderer);
    Object.assign(shader.uniforms, CAMPUS_3TO2_UNIFORMS);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\n' + GLSL_VERTEX_COMMON_STATIC)
      .replace('#include <worldpos_vertex>', VERTEX_PASS_STATIC);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\n' + GLSL_FRAG_COMMON)
      .replace(/vec3 outgoingLight = [^;]+;/, (declaration) => declaration + fragBlock.slice(fragBlock.indexOf(';') + 1));
  };
  mat.needsUpdate = true;
  return true;
}


export { UNIFIED_SHRUB_FRAGMENT_BLOCK, LAWN_FRAGMENT_BLOCK, BARK_FRAGMENT_BLOCK, makeSolidFoliageBlock };
