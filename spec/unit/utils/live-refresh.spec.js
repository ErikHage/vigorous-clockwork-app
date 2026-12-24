import { flushPromises, mount } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import { useClockworkStore } from '@/store/clockwork';
import { liveRefresh, REFRESH_MS } from '@/utils/live-refresh';

describe('liveRefresh', () => {
    let load;
    let hidden;

    const show = async visible => {
        hidden = !visible;
        document.dispatchEvent(new Event('visibilitychange'));
        await flushPromises();
    };

    beforeEach(() => {
        vi.useFakeTimers();
        hidden = false;
        vi.spyOn(document, 'hidden', 'get').mockImplementation(() => hidden);
        setActivePinia(createPinia());
        load = vi.spyOn(useClockworkStore(), 'load').mockResolvedValue();
    });

    afterEach(() => {
        vi.useRealTimers();
        vi.restoreAllMocks();
    });

    const mountPage = async () => {
        const wrapper = mount({ mixins: [liveRefresh(['runs'])], template: '<div/>', render: () => null });
        await flushPromises();
        return wrapper;
    };

    it('loads its parts when the page opens, then every five seconds', async () => {
        await mountPage();
        expect(load.mock.calls).toEqual([[['runs']]]);

        await vi.advanceTimersByTimeAsync(REFRESH_MS * 2);
        expect(load).toHaveBeenCalledTimes(3);
    });

    it('waits for an answer before it counts the next five seconds', async () => {
        let answer;
        load.mockReturnValueOnce(new Promise(resolve => { answer = resolve; }));
        await mountPage();

        await vi.advanceTimersByTimeAsync(REFRESH_MS * 3);
        expect(load).toHaveBeenCalledTimes(1);

        answer();
        await vi.advanceTimersByTimeAsync(REFRESH_MS);
        expect(load).toHaveBeenCalledTimes(2);
    });

    it('stops while the tab is hidden, and loads at once when it is shown again', async () => {
        await mountPage();
        await show(false);
        await vi.advanceTimersByTimeAsync(REFRESH_MS * 3);
        expect(load).toHaveBeenCalledTimes(1);

        await show(true);
        expect(load).toHaveBeenCalledTimes(2);
        await vi.advanceTimersByTimeAsync(REFRESH_MS);
        expect(load).toHaveBeenCalledTimes(3);
    });

    it('stops once the page is left, even with a load going', async () => {
        const wrapper = await mountPage();
        let answer;
        load.mockReturnValueOnce(new Promise(resolve => { answer = resolve; }));
        await vi.advanceTimersByTimeAsync(REFRESH_MS);
        wrapper.unmount();
        answer();

        await vi.advanceTimersByTimeAsync(REFRESH_MS * 3);
        expect(load).toHaveBeenCalledTimes(2);
    });

    it('keeps to one timer when a refresh is asked for', async () => {
        const wrapper = await mountPage();
        await wrapper.vm.refreshNow();
        await vi.advanceTimersByTimeAsync(REFRESH_MS);

        expect(load).toHaveBeenCalledTimes(3);
    });
});
