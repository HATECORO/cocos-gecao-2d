import { director, Director, Label, Node } from "cc";

export class SystemFontAdapter {
    private static initialized = false;
    private static readonly chineseCharacterPattern = /[\u3400-\u9fff]/;
    private static readonly chineseFontScale = 0.5;
    private static readonly resizedLabels = new WeakSet<Label>();

    public static init(): void {
        if (this.initialized) return;
        this.initialized = true;

        const currentScene = director.getScene();
        if (currentScene) this.applyToTree(currentScene);

        director.on(Director.EVENT_AFTER_SCENE_LAUNCH, this.applyToTree, this);
    }

    public static applyToTree(root: Node): void {
        for (const label of root.getComponentsInChildren(Label)) {
            if (!this.chineseCharacterPattern.test(label.string)) continue;

            label.useSystemFont = true;
            label.fontFamily = "Arial";

            if (this.resizedLabels.has(label)) continue;

            const fontSize = Math.max(1, Math.round(label.fontSize * this.chineseFontScale));
            label.fontSize = fontSize;
            // Bitmap fonts often used a much smaller lineHeight; system fonts need lineHeight >= fontSize
            // or glyphs get vertically clipped and look "squashed".
            label.lineHeight = Math.max(fontSize, Math.round(label.lineHeight * this.chineseFontScale));
            this.resizedLabels.add(label);
        }
    }
}
