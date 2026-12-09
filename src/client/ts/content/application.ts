import { fullscreenExitSVG, fullscreenSVG, radioButtonCheckedSVG, radioButtonUncheckedSVG } from 'harmony-svg';
import { addRemoveClass, createElement, createShadowRoot, defineHarmonySwitch, defineHarmonyTab, defineHarmonyTabGroup, defineHarmonyToggleButton, HTMLHarmonySwitchElement, HTMLHarmonyToggleButtonElement, I18n } from 'harmony-ui';
import { Map2 } from 'harmony-utils';
import marketHistoryCSS from '../../css/content.css';
import english from '../../json/i18n/english.json';
import french from '../../json/i18n/french.json';
import { SUFFIX } from './constants';
import { Controller, TextureUpdatedDetail } from './controller';
import { addOriginalMethod, getOriginalMethod } from './methods';
import { readyPromise } from './ready';
import { ContextType } from './record';
import { Recorder } from './recorder';
import { RecorderView } from './view/recorderview';
import { ShaderEditor } from './view/shadereditor';
import { TextureViewer } from './view/textureviewer';

export class Application {
	#allowed: { webgl: boolean, webgl2: boolean, webgpu: boolean } = { webgl: true, webgl2: true, webgpu: true };
	#htmlPanel?: ShadowRoot;
	#htmlShaderEditor?: ShaderEditor;
	#htmlRecorderView?: RecorderView;
	#recorder = new Recorder();
	#htmlTextureViewer?: TextureViewer;
	#methods = new Map2<ContextType, string, Function>();
	#webGLInitialized: { webgl: boolean, webgl2: boolean } = { webgl: false, webgl2: false };
	#originalRequestAnimationFrame = window.requestAnimationFrame;
	#originalCancelAnimationFrame = window.cancelAnimationFrame;

	constructor() {
		this.#initRequestAnimationFrame();
		this.#initOffscreenCanvas();
		this.#initHTMLCanvasElement();
		void this.#initI18n();
		Controller.addEventListener('textureupdated', event => this.#handleTextureUpdated(event.detail));
	}

	async #initI18n(): Promise<void> {
		await readyPromise;
		I18n.setOptions({ translations: [english, french] });
		I18n.start();
	}

	async #initPanel(): Promise<void> {
		if (this.#htmlPanel) {
			return;
		}

		defineHarmonyToggleButton(SUFFIX);
		defineHarmonySwitch(SUFFIX);
		defineHarmonyTabGroup(SUFFIX);
		defineHarmonyTab(SUFFIX);

		this.#htmlShaderEditor = new ShaderEditor();
		this.#htmlRecorderView = new RecorderView(this.#recorder);
		this.#htmlTextureViewer = new TextureViewer();

		let gl: HTMLHarmonySwitchElement, gl2: HTMLHarmonySwitchElement, gpu: HTMLHarmonySwitchElement;

		this.#htmlPanel = createShadowRoot('div', {
			adoptStyles: [marketHistoryCSS],
			//innerText: 'WebGPU',
			childs: [
				createElement('div', {
					class: 'header',
					childs: [
						createElement('harmony-toggle-button' + SUFFIX, {
							state: false,
							childs: [
								createElement('div', {
									slot: 'off',
									innerHTML: fullscreenSVG,
								}),
								createElement('div', {
									slot: 'on',
									innerHTML: fullscreenExitSVG,
								}),
							],
							$change: (event: Event) => addRemoveClass(this.#htmlPanel!.host as HTMLElement, 'maximized', (event.target as HTMLHarmonyToggleButtonElement).state),
							//this.#setPanelMaximized((event.target as HTMLHarmonyToggleButtonElement).state),
						}),
						createElement('span', {
							class: 'extension-name',
							innerText: 'WebGPU inspector',
						}),
						createElement('span', {
							class: 'toggles',
							childs: [
								createElement('harmony-switch' + SUFFIX, {
									'data-i18n': '#enable_all',
									state: true,
									$change: (event: Event) => {
										const state = (event.target as HTMLHarmonySwitchElement).state as boolean;
										this.#allowed.webgl = state;
										this.#allowed.webgl2 = state;
										this.#allowed.webgpu = state;

										gl.state = state;
										gl2.state = state;
										gpu.state = state;
									},
								}),
								gl = createElement('harmony-switch' + SUFFIX, {
									'data-i18n': '#enable_webgl',
									state: this.#allowed.webgl,
									$change: (event: Event) => this.#allowed.webgl = (event.target as HTMLHarmonySwitchElement).state as boolean,
								}) as HTMLHarmonySwitchElement,
								gl2 = createElement('harmony-switch' + SUFFIX, {
									'data-i18n': '#enable_webgl2',
									state: this.#allowed.webgl2,
									$change: (event: Event) => this.#allowed.webgl2 = (event.target as HTMLHarmonySwitchElement).state as boolean,
								}) as HTMLHarmonySwitchElement,
								gpu = createElement('harmony-switch' + SUFFIX, {
									'data-i18n': '#enable_webgpu',
									state: this.#allowed.webgpu,
									$change: (event: Event) => this.#allowed.webgpu = (event.target as HTMLHarmonySwitchElement).state as boolean,
								}) as HTMLHarmonySwitchElement,
							],
						}),
					],
				}),
				createElement('div', {
					class: 'toolbar',
					childs: [
						createElement('div', {
							childs: [
								createElement('harmony-toggle-button' + SUFFIX, {
									state: this.#recorder.isRecording(),
									'data-i18n': '#record',
									childs: [
										createElement('div', {
											slot: 'off',
											innerHTML: radioButtonUncheckedSVG,
										}),
										createElement('div', {
											slot: 'on',
											class: 'recording-on',
											innerHTML: radioButtonCheckedSVG,
										}),
									],
									$change: (event: Event) => this.#recorder.setRecording((event.target as HTMLHarmonyToggleButtonElement).state),
								}),
								createElement('span', {}),
							],
						}),
					],
				}),
				createElement('div', {
					class: 'content',
					child: createElement('harmony-tab-group' + SUFFIX, {
						childs: [
							createElement('harmony-tab' + SUFFIX, {
								'data-i18n': '#records',
								child: this.#htmlRecorderView.htmlElement,
							}),
							createElement('harmony-tab' + SUFFIX, {
								'data-i18n': '#shaders',
								child: this.#htmlShaderEditor.htmlElement,
							}),
							createElement('harmony-tab' + SUFFIX, {
								'data-i18n': '#textures',
								child: this.#htmlTextureViewer.htmlElement,
							}),
						],
					}),
					childs: [
						createElement('div', {
							class: 'filters',
							childs: [
							],
						}),
						createElement('div', {
							class: 'records',
							childs: [
							],
						}),
					],
				}),
			],
		});

		// We wait for page readiness. document.body doesn't exist before that
		await readyPromise;

		document.body.append(this.#htmlPanel.host);
	}

	#initRequestAnimationFrame(): void {
		window.requestAnimationFrame = (callback: FrameRequestCallback): number => {

			const c: (time: DOMHighResTimeStamp) => void = time => {

				const start = performance.now();
				this.#recorder.requestAnimationFrame(time);
				callback(time);
			}

			return this.#originalRequestAnimationFrame.call(window, c);
		};

		window.cancelAnimationFrame = (handle: number): void => {
			this.#originalCancelAnimationFrame.call(window, handle);
		};
	}

	#initOffscreenCanvas(): void {
		// eslint-disable-next-line @typescript-eslint/no-this-alias
		const that = this;

		// Capture the original method
		addOriginalMethod('offscreencanvas', 'getContext', window.OffscreenCanvas.prototype.getContext);

		// Note: we can't use an arrow function
		// eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
		window.OffscreenCanvas.prototype.getContext = function (this: OffscreenCanvas, contextId: OffscreenRenderingContextId, options?: any): OffscreenRenderingContext | null {
			switch (contextId) {
				case 'webgl':
					if (!that.#allowed.webgl) {
						return null;
					}
					that.#initWebGLHook();
					void that.#initPanel();
					break;
				case 'webgl2':
					if (!that.#allowed.webgl2) {
						return null;
					}
					that.#initWebGL2Hook();
					void that.#initPanel();
					break;
				case 'webgpu':
					if (!that.#allowed.webgpu) {
						return null;
					}
					void that.#initPanel();
					break;
			}

			const originalOffscreenCanvasGetContext = getOriginalMethod('offscreencanvas', 'getContext') as (contextId: OffscreenRenderingContextId, options?: any) => OffscreenRenderingContext | null;
			if (!originalOffscreenCanvasGetContext) {
				return null;
			}

			return originalOffscreenCanvasGetContext.call(this, contextId, options,);
		} as any;
	}

	#initHTMLCanvasElement(): void {
		// eslint-disable-next-line @typescript-eslint/no-this-alias
		const that = this;

		// Capture the original method
		addOriginalMethod('canvas2d', 'getContext', window.HTMLCanvasElement.prototype.getContext);

		// Note: we can't use an arrow function
		// eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
		window.HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, contextId: OffscreenRenderingContextId, options?: any): RenderingContext | null {
			switch (contextId) {
				case 'webgl':
					if (!that.#allowed.webgl) {
						return null;
					}
					that.#initWebGLHook();
					void that.#initPanel();
					break;
				case 'webgl2':
					if (!that.#allowed.webgl2) {
						return null;
					}
					that.#initWebGL2Hook();
					void that.#initPanel();
					break;
				case 'webgpu':
					if (!that.#allowed.webgpu) {
						return null;
					}
					void that.#initPanel();
					break;
			}

			const originalHTMLCanvasElementGetContext = getOriginalMethod('canvas2d', 'getContext') as ((contextId: string, options?: any) => RenderingContext | null) | undefined;
			if (!originalHTMLCanvasElementGetContext) {
				return null;
			}

			return originalHTMLCanvasElementGetContext.call(this, contextId, options,);
		} as any;
	}

	#initWebGLHook(): void {
		this.#initWebAnyHook('webgl');
	}

	#initWebGL2Hook(): void {
		this.#initWebAnyHook('webgl2');
	}

	#initWebAnyHook(contextId: 'webgl' | 'webgl2'): void {
		if (this.#webGLInitialized[contextId]) {
			return;
		}
		this.#webGLInitialized[contextId] = true;

		const canvas = createElement('canvas') as HTMLCanvasElement;
		const originalHTMLCanvasElementGetContext = getOriginalMethod('canvas2d', 'getContext') as ((contextId: string, options?: any) => RenderingContext | null) | undefined;
		if (!originalHTMLCanvasElementGetContext) {
			return;
		}

		const webGLAnyContext = originalHTMLCanvasElementGetContext.call(canvas, contextId) as RenderingContext | null;

		if (!webGLAnyContext) {
			console.error(`Unable to create a ${contextId} context`);
		}

		const proto = Object.getPrototypeOf(webGLAnyContext);
		const context = contextId === 'webgl' ? window.WebGLRenderingContext : window.WebGL2RenderingContext;
		for (const propertyName of Object.getOwnPropertyNames(proto)) {
			const propertyValue = (webGLAnyContext as any)[propertyName];
			if (typeof propertyValue !== 'function') {
				continue;
			}

			this.#methods.set(contextId, propertyName, propertyValue);
			addOriginalMethod(contextId, propertyName, propertyValue);
			const that = this;

			(context.prototype as any)[propertyName] = function (...args: any[]): any {
				if (!that.#allowed[contextId]) {
					return null;
				}
				const start = performance.now();
				//const result = propertyValue.apply(this, args);
				const end = performance.now();
				const result = that.#recorder.addRecord(contextId, this, propertyName, propertyValue, args);

				return result;
			};
		}
	}

	async #handleTextureUpdated(detail: TextureUpdatedDetail): Promise<void> {
		await this.#initPanel();
		if (!detail.image) {
			return;
		}
		this.#htmlTextureViewer?.updateTexture(detail.contextType, detail.texture, detail.image);
	}
}
