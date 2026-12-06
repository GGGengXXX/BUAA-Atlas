/**
 * 室外通用天气材质着色器注入（共享 Uniform，O(1) 实时更新全校建筑、屋面、道路、植被配色与地表效果）：
 * - 晴/多云/阴/雾/雨/雷雨/雪/沙尘 各自独立的色彩氛围与饱和度调性；
 * - 雪天：建筑屋顶、檐口、窗台、树冠、绿地、广场与道路边缘自然覆雪，车行沥青主道保留清扫/压实感与微弱雪光；
 * - 雨天：路面与建筑外墙湿润变深，地面平坦区生成清晰边缘的反射积水潭与动态雨滴涟漪；
 * - 沙尘：朝上表面薄覆暖赭沙尘；
 * - 晨昏/夜晚/暴雨：建筑外立面蓝灰玻璃区域自动点亮柔和暖黄室内窗光。
 *
 * 自动跳过室内空间、人物、第一人称手臂、倒影水面与自发光标识；支持在 renderReference 截图中一键置零复原。
 */

import * as T from "three";

export interface WeatherSurfaceUniforms {
  uWeatherSnow: { value: number };
  uWeatherWet: { value: number };
  uWeatherDust: { value: number };
  uWeatherNight: { value: number };
  uWeatherSat: { value: number };
  uWeatherTime: { value: number };
  uWeatherLightning: { value: number };
  uWeatherRainRate: { value: number };
  uWeatherTint: { value: T.Vector3 };
  uWeatherSkyReflect: { value: T.Color };
}

export function createWeatherSurfaceUniforms(): WeatherSurfaceUniforms {
  return {
    uWeatherSnow: { value: 0 },
    uWeatherWet: { value: 0 },
    uWeatherDust: { value: 0 },
    uWeatherNight: { value: 0 },
    uWeatherSat: { value: 1 },
    uWeatherTime: { value: 0 },
    uWeatherLightning: { value: 0 },
    uWeatherRainRate: { value: 0 },
    uWeatherTint: { value: new T.Vector3(1, 1, 1) },
    uWeatherSkyReflect: { value: new T.Color("#9fb4c7") },
  };
}

const SKIP_SUBTREE_NAME =
  /室内|宿舍楼层|公共连廊|公共空间|地下一层|楼板与墙体|书架|门厅|短梯|倒影|水面|气象特效/;

const VERTEX_PARS = /* glsl */ `
varying vec3 vWeatherWorldPos;
varying vec3 vWeatherWorldNormal;
`;

const VERTEX_INJECT = /* glsl */ `
vec4 wxWorldPos = vec4( transformed, 1.0 );
vec3 wxWorldNormal = objectNormal;
#ifdef USE_BATCHING
  wxWorldPos = batchingMatrix * wxWorldPos;
  wxWorldNormal = mat3( batchingMatrix ) * wxWorldNormal;
#endif
#ifdef USE_INSTANCING
  wxWorldPos = instanceMatrix * wxWorldPos;
  wxWorldNormal = mat3( instanceMatrix ) * wxWorldNormal;
#endif
wxWorldPos = modelMatrix * wxWorldPos;
wxWorldNormal = mat3( modelMatrix ) * wxWorldNormal;
vWeatherWorldPos = wxWorldPos.xyz;
vWeatherWorldNormal = length( wxWorldNormal ) > 1e-5 ? normalize( wxWorldNormal ) : vec3( 0.0, 1.0, 0.0 );
`;

const FRAGMENT_PARS = /* glsl */ `
uniform float uWeatherSnow;
uniform float uWeatherWet;
uniform float uWeatherDust;
uniform float uWeatherNight;
uniform float uWeatherSat;
uniform float uWeatherTime;
uniform float uWeatherLightning;
uniform float uWeatherRainRate;
uniform vec3 uWeatherTint;
uniform vec3 uWeatherSkyReflect;
varying vec3 vWeatherWorldPos;
varying vec3 vWeatherWorldNormal;

float wxHash21( vec2 p ) {
  p = fract( p * vec2( 123.34, 456.21 ) );
  p += dot( p, p + 45.32 );
  return fract( p.x * p.y );
}

float wxNoise2( vec2 p ) {
  vec2 i = floor( p );
  vec2 f = fract( p );
  vec2 u = f * f * ( 3.0 - 2.0 * f );
  float a = wxHash21( i );
  float b = wxHash21( i + vec2( 1.0, 0.0 ) );
  float c = wxHash21( i + vec2( 0.0, 1.0 ) );
  float d = wxHash21( i + vec2( 1.0, 1.0 ) );
  return mix( mix( a, b, u.x ), mix( c, d, u.x ), u.y );
}

float wxFbm( vec2 p ) {
  float v = 0.0;
  v += 0.56 * wxNoise2( p );
  v += 0.29 * wxNoise2( p * 2.13 + vec2( 17.3, 9.1 ) );
  v += 0.15 * wxNoise2( p * 4.47 + vec2( 5.7, 23.4 ) );
  return v;
}

float wxPuddleRipples( vec2 xz, float t ) {
  vec2 cell = floor( xz * 1.45 );
  vec2 local = fract( xz * 1.45 ) - 0.5;
  float h = wxHash21( cell );
  float cycle = fract( t * ( 0.85 + h * 0.75 ) + h * 11.7 );
  vec2 offset = vec2( wxHash21( cell + 3.1 ), wxHash21( cell + 7.9 ) ) - 0.5;
  float dist = length( local - offset * 0.42 );
  float radius = cycle * 0.44;
  float ring = exp( -pow( ( dist - radius ) * 22.0, 2.0 ) );
  float ring2 = exp( -pow( ( dist - max( 0.0, radius - 0.075 ) ) * 28.0, 2.0 ) ) * 0.45;
  return ( ring + ring2 ) * ( 1.0 - cycle ) * smoothstep( 0.02, 0.12, cycle );
}
`;

const FRAGMENT_DIFFUSE_INJECT = /* glsl */ `
float wxPuddleSpec = 0.0;
float wxWindowMask = 0.0;
{
  vec3 wxN = normalize( vWeatherWorldNormal );
  float wxUp = clamp( wxN.y, 0.0, 1.0 );
  vec2 wxXZ = vWeatherWorldPos.xz;
  vec3 wxOrig = diffuseColor.rgb;
  float wxLuma0 = dot( wxOrig, vec3( 0.299, 0.587, 0.114 ) );
  float wxMaxC = max( wxOrig.r, max( wxOrig.g, wxOrig.b ) );
  float wxMinC = min( wxOrig.r, min( wxOrig.g, wxOrig.b ) );
  float wxChroma = wxMaxC - wxMinC;
  bool wxIsGreen = ( wxOrig.g - wxOrig.r ) > 0.018 && wxOrig.g > wxOrig.b * 0.92;
  bool wxIsAsphalt = vWeatherWorldPos.y < 0.22 && wxUp > 0.88 && wxChroma < 0.085 && wxLuma0 > 0.07 && wxLuma0 < 0.34;
  bool wxIsGlass = vWeatherWorldPos.y > 1.35 && abs( wxN.y ) < 0.38 && ( wxOrig.b - wxOrig.r ) > 0.028 && wxOrig.b > 0.09 && wxOrig.b < 0.62;
  if ( wxIsGlass && uWeatherNight > 0.01 ) {
    vec2 wxWinCell = vec2( floor( ( wxXZ.x + wxXZ.y ) * 0.27 ), floor( vWeatherWorldPos.y * 0.285 ) );
    float wxLit = step( 0.42, wxHash21( wxWinCell + floor( wxXZ * 0.05 ) ) );
    wxWindowMask = wxLit * uWeatherNight;
  }

  // 1. 每种天气独立的整体色调与饱和度倾向
  float wxLuma = dot( diffuseColor.rgb, vec3( 0.299, 0.587, 0.114 ) );
  diffuseColor.rgb = mix( vec3( wxLuma ), diffuseColor.rgb, uWeatherSat );
  diffuseColor.rgb *= uWeatherTint;

  // 2. 雨天湿润与地面反光积水潭
  if ( uWeatherWet > 0.005 ) {
    float wxDamp = uWeatherWet * mix( 0.35, 1.0, wxUp );
    // 植被雨洗后更深翠，石材与沥青吸水后压暗
    if ( wxIsGreen ) {
      diffuseColor.rgb *= mix( vec3( 1.0 ), vec3( 0.80, 0.92, 0.84 ), wxDamp );
    } else {
      diffuseColor.rgb *= mix( 1.0, wxIsAsphalt ? 0.56 : 0.74, wxDamp );
    }

    // 地面平坦硬质区域形成清晰边缘的镜面积水潭与湿润边圈
    if ( vWeatherWorldPos.y < 0.36 && vWeatherWorldPos.y > -0.25 && wxUp > 0.86 && !wxIsGreen ) {
      float wxPoolField = wxFbm( wxXZ * 0.125 + vec2( 3.1, 7.4 ) );
      float wxMicro = wxNoise2( wxXZ * 0.48 );
      float wxThreshold = mix( 0.68, 0.47, uWeatherWet );
      float wxPool = smoothstep( wxThreshold, wxThreshold + 0.045, wxPoolField * 0.84 + wxMicro * 0.16 );
      float wxRim = smoothstep( wxThreshold - 0.055, wxThreshold + 0.008, wxPoolField * 0.84 + wxMicro * 0.16 );
      // 积水外围湿边明显压暗，凸显清晰水岸线
      diffuseColor.rgb *= mix( 1.0, 0.64, wxRim * uWeatherWet );
      if ( wxPool > 0.01 ) {
        vec3 wxView = normalize( cameraPosition - vWeatherWorldPos );
        float wxFresnel = pow( 1.0 - clamp( dot( wxView, wxN ), 0.0, 1.0 ), 2.2 );
        // 水面深冷底色叠加明亮天光倒影，和旁边干湿石板拉开清晰质感差异
        vec3 wxWaterBase = diffuseColor.rgb * vec3( 0.46, 0.54, 0.62 );
        vec3 wxSkyMirror = mix( uWeatherSkyReflect * 1.08, vec3( 0.86, 0.93, 1.0 ), 0.30 + 0.35 * wxFresnel );
        wxSkyMirror += vec3( 0.45, 0.58, 0.74 ) * uWeatherLightning;
        float wxReflWeight = wxPool * uWeatherWet * ( 0.42 + 0.48 * wxFresnel );
        diffuseColor.rgb = mix( wxWaterBase, wxSkyMirror, clamp( wxReflWeight, 0.0, 0.88 ) );
        float wxRip = uWeatherRainRate > 0.05 ? wxPuddleRipples( wxXZ, uWeatherTime ) * uWeatherRainRate : 0.0;
        wxPuddleSpec = wxPool * uWeatherWet * ( 0.16 + 0.34 * wxFresnel + wxRip * 0.68 );
      }
    }
  }

  // 3. 沙尘落灰效果
  if ( uWeatherDust > 0.005 ) {
    float wxDustFilm = uWeatherDust * smoothstep( 0.35, 0.85, wxUp ) * ( 0.22 + 0.16 * wxNoise2( wxXZ * 0.18 ) );
    diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.78, 0.66, 0.46 ), wxDustFilm );
  }

  // 4. 下雪积雪效果（屋顶、檐口、树冠、绿地与路边厚积雪；沥青车道保留压痕/部分清扫感）
  if ( uWeatherSnow > 0.005 ) {
    float wxSnowDrift = wxFbm( wxXZ * 0.14 + vec2( 11.2, 4.7 ) );
    float wxSnowFine = wxNoise2( wxXZ * 1.15 );
    float wxSlope = smoothstep( 0.38, 0.78, wxUp + ( wxSnowDrift - 0.5 ) * 0.22 );
    float wxCov = wxSlope * uWeatherSnow;

    if ( vWeatherWorldPos.y > 1.85 ) {
      // 建筑屋面、高处女儿墙、挑檐与高树冠：厚实洁白积雪
      wxCov *= wxIsGreen ? ( 0.58 + 0.36 * wxSnowDrift ) : ( 0.82 + 0.18 * wxSnowFine );
    } else if ( wxIsGreen ) {
      // 草坪、绿地、低矮灌木：蓬松积雪覆盖
      wxCov *= ( 0.84 + 0.16 * wxSnowDrift );
    } else if ( wxIsAsphalt ) {
      // 沥青主路中间被车辆与行人踩实，保留深灰湿润路面与稀疏雪斑；路缘留雪更多
      float wxSlush = smoothstep( 0.52, 0.82, wxSnowDrift * 0.75 + wxSnowFine * 0.25 );
      wxCov *= mix( 0.14, 0.48, wxSlush );
    } else {
      // 人行道、建筑散水与广场：自然斑驳积雪
      wxCov *= ( 0.56 + 0.40 * wxSnowDrift );
    }

    // 墙脚积雪溅边（建筑物贴地 0.42m 内有风吹靠墙雪缘）
    if ( vWeatherWorldPos.y >= -0.05 && vWeatherWorldPos.y < 0.46 && abs( wxN.y ) < 0.4 ) {
      float wxBaseEdge = ( 1.0 - smoothstep( 0.06, 0.44, vWeatherWorldPos.y + ( wxSnowDrift - 0.5 ) * 0.18 ) );
      wxCov = max( wxCov, wxBaseEdge * uWeatherSnow * 0.68 );
    }

    wxCov = clamp( wxCov, 0.0, 0.96 );
    // 太阳微晶雪光 + 冷暖冰蓝阴影层次
    float wxSparkle = pow( wxNoise2( wxXZ * 8.5 + vec2( vWeatherWorldPos.y * 4.0 ) ), 7.0 ) * 0.16;
    vec3 wxSnowColor = mix( vec3( 0.83, 0.89, 0.95 ), vec3( 0.96, 0.98, 1.00 ), 0.45 + 0.55 * wxSnowFine ) + wxSparkle;
    diffuseColor.rgb = mix( diffuseColor.rgb, wxSnowColor, wxCov );
  }
}
`;

const FRAGMENT_EMISSIVE_INJECT = /* glsl */ `
if ( wxWindowMask > 0.01 ) {
  float wxWarmVar = wxHash21( floor( vWeatherWorldPos.xz * 0.27 ) + floor( vWeatherWorldPos.y * 0.285 ) );
  vec3 wxWarmLight = mix( vec3( 1.0, 0.78, 0.44 ), vec3( 1.0, 0.90, 0.68 ), wxWarmVar );
  totalEmissiveRadiance += wxWarmLight * wxWindowMask * 0.56;
}
if ( wxPuddleSpec > 0.005 ) {
  totalEmissiveRadiance += ( uWeatherSkyReflect * 0.62 + vec3( 0.26, 0.34, 0.42 ) + vec3( uWeatherLightning * 0.92 ) ) * wxPuddleSpec;
}
`;

function isIndoorOrExcluded(obj: T.Object3D, extraExcluded: Set<T.Object3D>): boolean {
  let cursor: T.Object3D | null = obj;
  while (cursor) {
    if (extraExcluded.has(cursor)) return true;
    if (cursor.userData?.weatherIgnore) return true;
    if (cursor.name && SKIP_SUBTREE_NAME.test(cursor.name)) return true;
    cursor = cursor.parent;
  }
  return false;
}

function isPatchableOutdoorMaterial(material: T.Material): material is
  | T.MeshLambertMaterial
  | T.MeshPhongMaterial
  | T.MeshStandardMaterial {
  if (
    !(
      material instanceof T.MeshLambertMaterial ||
      material instanceof T.MeshPhongMaterial ||
      material instanceof T.MeshStandardMaterial
    )
  ) {
    return false;
  }
  // 透明玻璃或淡出特效跳过，避免积雪浮在半透玻璃片上；alphaTest 树叶保留。
  if (material.transparent && material.opacity < 0.85 && material.alphaTest <= 0) {
    return false;
  }
  // 室内自发光补光材质（如沙河图书馆 indoorMatte、老主楼室内）不覆雪不淋雨。
  if (material.emissiveIntensity > 0.05 && material.emissive.getHex() !== 0) {
    return false;
  }
  return true;
}

function patchMaterial(
  material: T.MeshLambertMaterial | T.MeshPhongMaterial | T.MeshStandardMaterial,
  uniforms: WeatherSurfaceUniforms,
): void {
  if (material.userData?.weatherPatched) return;
  material.userData = { ...material.userData, weatherPatched: true };

  const previousCompile = material.onBeforeCompile;
  const previousCacheKey = material.customProgramCacheKey?.bind(material);

  material.customProgramCacheKey = () => {
    const base = previousCacheKey ? previousCacheKey() : "";
    return base ? `${base}|atlas-weather-v1` : "atlas-weather-v1";
  };

  material.onBeforeCompile = (shader, renderer) => {
    previousCompile?.call(material, shader, renderer);
    Object.assign(shader.uniforms, uniforms);

    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", `#include <common>\n${VERTEX_PARS}`)
      .replace(
        "#include <project_vertex>",
        `#include <project_vertex>\n${VERTEX_INJECT}`,
      );

    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", `#include <common>\n${FRAGMENT_PARS}`)
      .replace(
        "#include <color_fragment>",
        `#include <color_fragment>\n${FRAGMENT_DIFFUSE_INJECT}`,
      )
      .replace(
        "#include <emissivemap_fragment>",
        `#include <emissivemap_fragment>\n${FRAGMENT_EMISSIVE_INJECT}`,
      );
  };
  material.needsUpdate = true;
}

/** 遍历整个校园场景，为所有室外受光材质绑定共享天气着色器。返回受控材质数量。 */
export function attachWeatherSurfaceShaders(
  scene: T.Scene,
  uniforms: WeatherSurfaceUniforms,
  excludedRoots: Iterable<T.Object3D> = [],
): number {
  const excluded = new Set(excludedRoots);
  const visited = new Set<T.Material>();
  let patched = 0;

  scene.traverse((obj) => {
    if (isIndoorOrExcluded(obj, excluded)) return;
    if (!(obj instanceof T.Mesh)) return;
    // Reflector 继承自 Mesh 但含自定义 ShaderMaterial，isPatchableOutdoorMaterial 会跳过。
    const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
    for (const mat of mats) {
      if (!mat || visited.has(mat)) continue;
      visited.add(mat);
      if (!isPatchableOutdoorMaterial(mat)) continue;
      patchMaterial(mat, uniforms);
      patched++;
    }
  });

  return patched;
}
