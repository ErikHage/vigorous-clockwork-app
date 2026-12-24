import { getAssetPath } from '@/utils/assets';

it('puts a file under the asset path, with one slash between them', () => {
    expect(getAssetPath('ai-robin.jpg')).toBe('/assets-test/ai-robin.jpg');
    expect(getAssetPath('/ai-robin.jpg')).toBe('/assets-test/ai-robin.jpg');
});
