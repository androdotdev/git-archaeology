import * as T from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
function load(file: string) {
  const loader = new GLTFLoader();
  // Bedrock uses an older glTF material extension. Its diffuse map is the base color.
  loader.register((parser) => ({
    name: "KHR_materials_pbrSpecularGlossiness",
    async beforeRoot() {
      for (const material of parser.json.materials || []) {
        const legacy = material.extensions?.KHR_materials_pbrSpecularGlossiness;
        if (legacy)
          material.pbrMetallicRoughness = {
            baseColorTexture: legacy.diffuseTexture,
            metallicFactor: 0,
            roughnessFactor: 1,
          };
      }
    },
  }));
  return loader.loadAsync("/models/" + file);
}
const models = new Map<string, Promise<T.Group>>();
export function standalone(file: string) {
  const existing = models.get(file);
  if (existing) return existing;
  const pending = load(file)
    .catch(async (error) => {
      if (file !== "minecraft_iron_ore.glb") throw error;
      const fallback = await load("minecraft_gold_ore.glb");
      fallback.scene.traverse((child) => {
        if (
          child instanceof T.Mesh &&
          child.material instanceof T.MeshStandardMaterial
        )
          child.material.onBeforeCompile = (
            shader: T.WebGLProgramParametersWithUniforms,
          ) => {
            shader.fragmentShader = shader.fragmentShader.replace(
              "#include <map_fragment>",
              `#include <map_fragment>
 if(diffuseColor.r-diffuseColor.b>0.08) diffuseColor.rgb=vec3(1.,.59,.39)*diffuseColor.r;`,
            );
          };
      });
      fallback.scene.userData.substitute = true;
      return fallback;
    })
    .then(({ scene }) => {
      const bounds = new T.Box3().setFromObject(scene, true);
      const size = bounds.getSize(new T.Vector3());
      scene.position.sub(bounds.getCenter(new T.Vector3()));
      scene.traverse((child) => {
        if (child instanceof T.Mesh && child.material?.map)
          child.material.map.magFilter = T.NearestFilter;
      });
      const normalized = new T.Group();
      normalized.add(scene);
      normalized.scale.set(2 / size.x, 2 / size.y, 2 / size.z);
      const root = new T.Group();
      root.add(normalized);
      root.userData.substitute = !!scene.userData.substitute;
      return root;
    })
    .catch((error) => {
      models.delete(file);
      throw error;
    });
  models.set(file, pending);
  return pending;
}
