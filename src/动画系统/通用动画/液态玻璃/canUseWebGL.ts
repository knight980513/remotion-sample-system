/** 预览前检测浏览器能否创建 WebGL（与 Three.js 要求一致） */
export const canUseWebGL = (): boolean => {
	if (typeof document === 'undefined') {
		return true;
	}
	try {
		const canvas = document.createElement('canvas');
		return !!(
			canvas.getContext('webgl2') ||
			canvas.getContext('webgl') ||
			canvas.getContext('experimental-webgl' as 'webgl')
		);
	} catch {
		return false;
	}
};
