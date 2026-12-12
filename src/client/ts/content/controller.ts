import { ContextType } from './record';
import { ProgramRecord, ShaderRecord } from './recorder';
import { ShaderType, WebGLAnyRenderingContext } from './types';

export type ControllerEvent =
	'shaderadded'
	| 'shaderdeleted'
	| 'shadersource'
	| 'recompileprogram'
	| 'identifyshader'
	| 'resetshader'
	| 'requestanimationframe'
	| 'textureupdated'
	| 'attachshader'
	| 'programlinked'
	;

// Same as CustomEventInit with required detail
export interface ControllerEventInit<T = any> extends EventInit {
	detail: T;
}

export class Controller {
	static readonly #eventTarget = new EventTarget();

	static addEventListener(type: 'shaderadded', callback: (evt: CustomEvent<ShaderSource>) => void, options?: AddEventListenerOptions | boolean): void;
	static addEventListener(type: 'shaderdeleted', callback: (evt: CustomEvent<ShaderSource>) => void, options?: AddEventListenerOptions | boolean): void;
	static addEventListener(type: 'shadersource', callback: (evt: CustomEvent<ShaderSource>) => void, options?: AddEventListenerOptions | boolean): void;
	static addEventListener(type: 'recompileprogram', callback: (evt: CustomEvent<RecompileProgram>) => void, options?: AddEventListenerOptions | boolean): void;
	static addEventListener(type: 'identifyshader', callback: (evt: CustomEvent<IdentifyShader>) => void, options?: AddEventListenerOptions | boolean): void;
	static addEventListener(type: 'resetshader', callback: (evt: CustomEvent<ResetShader>) => void, options?: AddEventListenerOptions | boolean): void;
	static addEventListener(type: 'requestanimationframe', callback: (evt: CustomEvent<DOMHighResTimeStamp>) => void, options?: AddEventListenerOptions | boolean): void;
	static addEventListener(type: 'textureupdated', callback: (evt: CustomEvent<TextureUpdatedDetail>) => void, options?: AddEventListenerOptions | boolean): void;
	static addEventListener(type: 'attachshader', callback: (evt: CustomEvent<ProgramRecord>) => void, options?: AddEventListenerOptions | boolean): void;
	static addEventListener(type: 'programlinked', callback: (evt: CustomEvent<ProgramRecord>) => void, options?: AddEventListenerOptions | boolean): void;
	static addEventListener(type: ControllerEvent, callback: (evt: CustomEvent) => void, options?: AddEventListenerOptions | boolean): void {
		this.#eventTarget.addEventListener(type, callback as (evt: Event) => void, options);
	}

	static dispatchEvent(type: 'shaderadded', options: ControllerEventInit<ShaderSource>): boolean;
	static dispatchEvent(type: 'shaderdeleted', options: ControllerEventInit<ShaderSource>): boolean;
	static dispatchEvent(type: 'shadersource', options: ControllerEventInit<ShaderSource>): boolean;
	static dispatchEvent(type: 'recompileprogram', options: ControllerEventInit<RecompileProgram>): boolean;
	static dispatchEvent(type: 'identifyshader', options: ControllerEventInit<IdentifyShader>): boolean;
	static dispatchEvent(type: 'resetshader', options: ControllerEventInit<ResetShader>): boolean;
	static dispatchEvent(type: 'requestanimationframe', options: ControllerEventInit<DOMHighResTimeStamp>): boolean;
	static dispatchEvent(type: 'textureupdated', options: ControllerEventInit<TextureUpdatedDetail>): boolean;
	static dispatchEvent(type: 'attachshader', options: ControllerEventInit<ProgramRecord>): boolean;
	static dispatchEvent(type: 'programlinked', options: ControllerEventInit<ProgramRecord>): boolean;
	static dispatchEvent<T>(type: ControllerEvent, options?: CustomEventInit<T>): boolean {
		return this.#eventTarget.dispatchEvent(new CustomEvent<T>(type, options));
	}

	static removeEventListener(type: ControllerEvent, callback: EventListenerOrEventListenerObject | null, options?: EventListenerOptions | boolean): void {
		this.#eventTarget.removeEventListener(type, callback, options);
	}
}

export type ShaderSource = ShaderRecord;

export type RecompileProgram = {
	name: string;
	type: ShaderType;
	source: string;
};

export type IdentifyShader = {
	name: string;
	//type: ShaderType;
};

export type ResetShader = {
	name: string;
	type: ShaderType;
};

export type TextureUpdatedDetail = {
	contextType: ContextType;
	context: WebGLAnyRenderingContext;
	texture: WebGLTexture;
	image: HTMLImageElement | null;
};
