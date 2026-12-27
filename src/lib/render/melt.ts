import {
	Float32BufferAttribute,
	Mesh,
	type BufferGeometry,
	type Material,
	type MeshStandardMaterial,
	type Object3D
} from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

/** All the parts of a body as one mesh in one material (with `vertexColors`): each part would be drawn by itself, and once more for its shadow. */
export function melt(body: Object3D, material: Material): Mesh {
	const parts: BufferGeometry[] = [];
	body.updateMatrixWorld();
	body.traverse((part) => {
		if (!(part instanceof Mesh)) return;
		const shape: BufferGeometry = part.geometry.clone().applyMatrix4(part.matrixWorld);
		const { color } = part.material as MeshStandardMaterial;
		const colors = Array.from({ length: shape.getAttribute('position').count }, () =>
			color.toArray()
		);
		parts.push(shape.setAttribute('color', new Float32BufferAttribute(colors.flat(), 3)));
	});
	const mesh = new Mesh(mergeGeometries(parts), material);
	mesh.castShadow = true;
	return mesh;
}
