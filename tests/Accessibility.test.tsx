import * as React from 'react';
import { KeyCode } from '@rc-component/util';
import Select from '../src';
import { injectRunAllTimers, expectOpen, keyDown, toggleOpen } from './utils/common';
import { act, createEvent, fireEvent, render } from '@testing-library/react';

describe('Select.Accessibility', () => {
  injectRunAllTimers(jest);

  beforeEach(() => {
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('pass aria info to internal input', () => {
    const MySelect = Select as any;
    const { container } = render(<MySelect aria-label="light" data-attr="bamboo" useless="2333" />);
    expect(container.querySelector('input')!.getAttribute('aria-label')).toEqual('light');
  });

  // https://github.com/ant-design/ant-design/issues/56841
  it('spacebar opens dropdown (ARIA combobox)', () => {
    const { container } = render(
      <Select
        options={[
          { label: 'Bamboo', value: 'bamboo' },
          { label: 'Light', value: 'light' },
        ]}
      />,
    );

    const selector = container.querySelector('.rc-select') as HTMLElement;
    expectOpen(container, false);

    fireEvent.focus(container.querySelector('input')!);
    keyDown(selector, 32, { key: ' ' });
    act(() => {
      jest.runAllTimers();
    });
    expectOpen(container);
  });

  describe('key-only keyboard events', () => {
    const options = ['a', 'b', 'c'].map((value) => ({ value }));

    it('navigates and selects after clicking the select', () => {
      const onChange = jest.fn();
      const { container } = render(<Select options={options} onChange={onChange} />);
      toggleOpen(container);

      const input = container.querySelector('input')!;
      ['ArrowDown', 'ArrowDown', 'Enter'].forEach((key) => {
        fireEvent.keyDown(input, { key });
        act(() => {
          jest.runAllTimers();
        });
      });

      expect(onChange).toHaveBeenCalledWith('c', expect.objectContaining({ value: 'c' }));
    });

    it('opens a focused select with ArrowDown and closes it with Escape', () => {
      const { container } = render(<Select options={options} />);
      const input = container.querySelector('input')!;
      fireEvent.focus(input);
      expectOpen(container, false);

      fireEvent.keyDown(input, { key: 'ArrowDown' });
      expectOpen(container);

      fireEvent.keyDown(input, { key: 'Escape' });
      expectOpen(container, false);
    });

    it('navigates and selects in multiple mode', () => {
      const onChange = jest.fn();
      const { container } = render(
        <Select mode="multiple" options={options} onChange={onChange} />,
      );
      toggleOpen(container);

      const input = container.querySelector('input')!;
      ['ArrowDown', 'Enter'].forEach((key) => {
        fireEvent.keyDown(input, { key });
        act(() => {
          jest.runAllTimers();
        });
      });

      expect(onChange).toHaveBeenCalledWith(['b'], [expect.objectContaining({ value: 'b' })]);
    });

    it('does not select when Enter confirms an IME composition', () => {
      const onChange = jest.fn();
      const { container } = render(<Select options={options} onChange={onChange} />);
      toggleOpen(container);

      const input = container.querySelector('input')!;
      fireEvent.keyDown(input, { key: 'Enter', isComposing: true });
      act(() => {
        jest.runAllTimers();
      });
      expect(onChange).not.toHaveBeenCalled();

      fireEvent.keyUp(input, { key: 'Enter' });
      fireEvent.keyDown(input, { key: 'Enter' });
      act(() => {
        jest.runAllTimers();
      });
      expect(onChange).toHaveBeenCalledWith('a', expect.objectContaining({ value: 'a' }));
    });

    it('does not select when a numeric Enter confirms an IME composition', () => {
      const onChange = jest.fn();
      const { container } = render(<Select options={options} onChange={onChange} />);
      toggleOpen(container);

      const input = container.querySelector('input')!;
      const composing = createEvent.keyDown(input, { key: 'Enter', isComposing: true });
      // Some browsers report Enter as keyCode 13 while confirming a composition.
      Object.defineProperty(composing, 'keyCode', { value: KeyCode.ENTER });
      fireEvent(input, composing);
      act(() => {
        jest.runAllTimers();
      });
      expect(onChange).not.toHaveBeenCalled();
    });

    it('does not navigate, prevent default, or arm selection on a composing ArrowDown', () => {
      const onChange = jest.fn();
      const { container } = render(<Select options={options} onChange={onChange} />);
      toggleOpen(container);

      const input = container.querySelector('input')!;
      const activeLabel = () =>
        container.querySelector('.rc-select-item-option-active .rc-select-item-option-content')
          ?.textContent;
      expect(activeLabel()).toBe('a');

      const composing = createEvent.keyDown(input, { key: 'ArrowDown', isComposing: true });
      fireEvent(input, composing);
      act(() => {
        jest.runAllTimers();
      });
      expect(composing.defaultPrevented).toBe(false);
      expect(activeLabel()).toBe('a');

      fireEvent.keyDown(input, { key: 'Enter' });
      act(() => {
        jest.runAllTimers();
      });
      expect(onChange).toHaveBeenCalledWith('a', expect.objectContaining({ value: 'a' }));
    });
  });

  // https://github.com/ant-design/ant-design/issues/31850
  it('active index should keep', async () => {
    const onActive = jest.fn();

    const { container } = render(
      <Select
        showSearch
        options={[
          {
            label: 'Little',
            value: 'little',
          },
          {
            label: 'Bamboo',
            value: 'bamboo',
          },
          {
            label: 'Light',
            value: 'light',
          },
        ]}
        onActive={onActive}
      />,
    );

    // First Match
    fireEvent.change(container.querySelector('input')!, { target: { value: 'b' } });
    await act(async () => {
      jest.runAllTimers();
      await Promise.resolve();
    });

    expectOpen(container);
    expect(
      document.querySelector('.rc-select-item-option-active .rc-select-item-option-content')
        .textContent,
    ).toEqual('Bamboo');
    expect(onActive).toHaveBeenCalledWith('bamboo');
    expect(onActive).toHaveBeenCalledTimes(1);

    keyDown(container.querySelector('input')!, KeyCode.ENTER);
    await act(async () => {
      jest.runAllTimers();
      await Promise.resolve();
    });
    expectOpen(container, false);

    // Next Match
    fireEvent.change(container.querySelector('input')!, { target: { value: '' } });
    await act(async () => {
      await Promise.resolve();
    });
    expect(onActive).toHaveBeenCalledWith('bamboo');
    expect(onActive).toHaveBeenCalledTimes(2);

    fireEvent.change(container.querySelector('input')!, { target: { value: 'not exist' } });
    await act(async () => {
      await Promise.resolve();
    });
    expect(onActive).toHaveBeenCalledWith(null);
    expect(onActive).toHaveBeenCalledTimes(3);

    fireEvent.change(container.querySelector('input')!, { target: { value: 'g' } });
    await act(async () => {
      await Promise.resolve();
    });
    expect(onActive).toHaveBeenCalledWith('light');
    expect(onActive).toHaveBeenCalledTimes(4);

    await act(async () => {
      jest.runAllTimers();
      await Promise.resolve();
    });

    expectOpen(container);
    expect(
      document.querySelector('.rc-select-item-option-active .rc-select-item-option-content')!
        .textContent,
    ).toEqual('Light');
  });

  // https://github.com/ant-design/ant-design/issues/51292
  it('edge bug', () => {
    const { container } = render(
      <Select
        mode="combobox"
        options={[
          {
            value: '123',
          },
          {
            value: '1234',
          },
          {
            value: '12345',
          },
        ]}
        defaultValue="123"
      />,
    );

    // Invalid key
    keyDown(container.querySelector('input')!, undefined);
    act(() => {
      jest.runAllTimers();
    });
    expectOpen(container, false);

    // Valid key
    keyDown(container.querySelector('input')!, KeyCode.A);
    act(() => {
      jest.runAllTimers();
    });
    expectOpen(container);
  });

  // https://github.com/ant-design/ant-design/issues/53713
  describe('Select ARIA attributes', () => {
    it.each([
      { mode: 'multiple', virtual: true },
      { mode: 'tags', virtual: false },
    ] as const)('exposes the $mode listbox as multiselectable', ({ mode, virtual }) => {
      const { getByRole, getAllByRole } = render(
        <Select
          open
          mode={mode}
          virtual={virtual}
          value={['a', 'b']}
          options={[{ value: 'a' }, { value: 'b' }]}
        />,
      );

      expect(getAllByRole('option', { selected: true })).toHaveLength(2);
      expect(getByRole('listbox')).toHaveAttribute('aria-multiselectable', 'true');
    });

    it('sets aria-multiselectable on an empty listbox in multiple mode', () => {
      const { getByRole } = render(<Select open mode="multiple" options={[]} />);
      expect(getByRole('listbox')).toHaveAttribute('aria-multiselectable', 'true');
    });

    it('should have correct aria and role attributes in virtual true', () => {
      render(
        <Select
          id="virtual-select"
          open={true}
          options={[
            {
              value: '123',
            },
            {
              value: '1234',
            },
            {
              value: '12345',
            },
          ]}
        />,
      );

      const dropdown = document.querySelector('#virtual-select_list');
      expect(dropdown).toHaveAttribute('role', 'listbox');
      expect(dropdown).not.toHaveAttribute('aria-multiselectable');

      const hiddenOptions = dropdown.querySelectorAll('div[style*="height: 0"] div[role="option"]');
      expect(hiddenOptions.length).toBeGreaterThan(0);
      hiddenOptions.forEach((option) => {
        expect(option).toHaveAttribute('role', 'option');
        const ariaSelected = option.getAttribute('aria-selected');
        if (ariaSelected !== null) {
          expect(['true', 'false']).toContain(ariaSelected);
        }
      });

      const rcVirtual = document.querySelector('.rc-select-dropdown-list-holder-inner');
      expect(rcVirtual).not.toHaveAttribute('role');
      const rcOptionItem = rcVirtual.querySelectorAll('.rc-select-item-option');

      rcOptionItem.forEach((option) => {
        expect(option).not.toHaveAttribute('role');
        expect(option).not.toHaveAttribute('aria-selected');
      });
    });

    it('reports the mapped value on virtual options', () => {
      render(
        <Select
          open
          virtual
          value={0}
          fieldNames={{ value: 'id' }}
          options={[
            { id: 0, label: 'Zero' },
            { id: 1, label: 'One' },
          ]}
        />,
      );
      const [selected, other] = document.querySelectorAll('[role="listbox"] [role="option"]');
      expect(selected).toHaveAttribute('aria-selected', 'true');
      expect(selected).toHaveTextContent('0');
      expect(other).toHaveAttribute('aria-selected', 'false');
    });

    it('should have correct aria-posinset and aria-setsize in virtual mode', () => {
      const { container } = render(
        <Select
          id="virtual-select"
          open
          options={[{ value: '1' }, { value: '2' }, { value: '3' }, { value: '4' }, { value: '5' }]}
        />,
      );

      // The hidden accessibility container is the listbox itself in virtual mode
      const getHiddenOptions = () =>
        Array.from(document.querySelectorAll('#virtual-select_list div[role="option"]'));

      // Active index is 0, so the hidden container renders options 0 and 1
      let hiddenOptions = getHiddenOptions();
      expect(hiddenOptions.map((option) => option.getAttribute('aria-posinset'))).toEqual([
        '1',
        '2',
      ]);
      hiddenOptions.forEach((option) => {
        expect(option).toHaveAttribute('aria-setsize', '5');
      });

      // Move active option to the middle of the list
      keyDown(container.querySelector('input')!, KeyCode.DOWN);
      keyDown(container.querySelector('input')!, KeyCode.DOWN);

      // Active index is 2, so the hidden container renders options 1, 2 and 3
      hiddenOptions = getHiddenOptions();
      expect(hiddenOptions.map((option) => option.getAttribute('aria-posinset'))).toEqual([
        '2',
        '3',
        '4',
      ]);
      hiddenOptions.forEach((option) => {
        expect(option).toHaveAttribute('aria-setsize', '5');
      });
    });

    it('aria-posinset and aria-setsize should skip group headers like native optgroup', () => {
      const { container } = render(
        <Select
          id="virtual-select"
          open
          options={[
            {
              label: 'First group',
              options: [{ value: '1' }, { value: '2' }, { value: '3' }],
            },
            {
              label: 'Second group',
              options: [{ value: '4' }, { value: '5' }, { value: '6' }],
            },
          ]}
        />,
      );

      const hiddenContainer = document.querySelector('#virtual-select_list');
      const getHiddenOptions = () =>
        Array.from(hiddenContainer.querySelectorAll('div[role="option"]'));
      const getGroupWrappers = () =>
        Array.from(hiddenContainer.querySelectorAll('div[role="group"]'));

      // Active option is the first real option (flatten index 1), so the
      // hidden container renders the first two options inside their group
      let groupWrappers = getGroupWrappers();
      expect(groupWrappers).toHaveLength(1);
      expect(groupWrappers[0]).toHaveAttribute('aria-label', 'First group');

      let hiddenOptions = getHiddenOptions();
      expect(hiddenOptions.map((option) => option.getAttribute('aria-posinset'))).toEqual([
        '1',
        '2',
      ]);
      hiddenOptions.forEach((option) => {
        expect(option).toHaveAttribute('aria-setsize', '6');
        expect(option.parentElement).toBe(groupWrappers[0]);
      });

      // Move into the second group: positions keep counting across groups
      keyDown(container.querySelector('input')!, KeyCode.DOWN);
      keyDown(container.querySelector('input')!, KeyCode.DOWN);
      keyDown(container.querySelector('input')!, KeyCode.DOWN);

      groupWrappers = getGroupWrappers();
      expect(groupWrappers).toHaveLength(1);
      expect(groupWrappers[0]).toHaveAttribute('aria-label', 'Second group');

      hiddenOptions = getHiddenOptions();
      expect(hiddenOptions.map((option) => option.getAttribute('aria-posinset'))).toEqual([
        '4',
        '5',
      ]);
      hiddenOptions.forEach((option) => {
        expect(option).toHaveAttribute('aria-setsize', '6');
        expect(option.parentElement).toBe(groupWrappers[0]);
      });
    });

    it('should split grouped and top-level options into separate segments', () => {
      const { container } = render(
        <Select
          id="virtual-select"
          open
          options={[
            {
              label: 'Group',
              options: [{ value: '1' }, { value: '2' }, { value: '3' }],
            },
            // Top-level option directly after a group, with no header between
            { value: '4' },
          ]}
        />,
      );

      const hiddenContainer = document.querySelector('#virtual-select_list');

      // Activate the last grouped option so the window spans the group
      // boundary: options '2', '3' (grouped) and '4' (top-level)
      keyDown(container.querySelector('input')!, KeyCode.DOWN);
      keyDown(container.querySelector('input')!, KeyCode.DOWN);

      // Grouped options stay wrapped; the top-level option renders bare
      const groupWrappers = Array.from(hiddenContainer.querySelectorAll('div[role="group"]'));
      expect(groupWrappers).toHaveLength(1);
      expect(groupWrappers[0]).toHaveAttribute('aria-label', 'Group');
      expect(
        Array.from(groupWrappers[0].querySelectorAll('div[role="option"]')).map((option) =>
          option.getAttribute('aria-posinset'),
        ),
      ).toEqual(['2', '3']);

      const topLevelOption = Array.from(
        hiddenContainer.querySelectorAll('div[role="option"]'),
      ).find((option) => option.getAttribute('aria-posinset') === '4');
      expect(topLevelOption).toBeTruthy();
      expect(topLevelOption.parentElement).toBe(hiddenContainer);
      expect(topLevelOption).toHaveAttribute('aria-setsize', '4');
    });

    it('should use group title in aria-label', () => {
      render(
        <Select
          id="virtual-select"
          open
          options={[
            {
              label: 'Group',
              title: 'Group title',
              options: [{ value: '1' }, { value: '2' }],
            },
          ]}
        />,
      );

      const hiddenContainer = document.querySelector('#virtual-select_list');
      const groupWrapper = hiddenContainer.querySelector('div[role="group"]');
      expect(groupWrapper).toHaveAttribute('aria-label', 'Group title');
    });

    it('should have correct aria and role attributes in virtual false', () => {
      render(
        <Select
          id="virtual-select"
          open
          virtual={false}
          options={[
            {
              value: '123',
            },
            {
              value: '1234',
            },
            {
              value: '12345',
            },
          ]}
        />,
      );

      const dropdown = document.querySelector('#virtual-select_list');
      expect(dropdown).toHaveAttribute('role', 'listbox');

      const options = dropdown.querySelectorAll('.rc-select-item-option');
      options.forEach((option) => {
        expect(option).toHaveAttribute('role', 'option');
        const ariaSelected = option.getAttribute('aria-selected');
        if (ariaSelected !== null) {
          expect(['true', 'false']).toContain(ariaSelected);
        }
      });
    });

    it('should pass aria and role attributes to Input component', async () => {
      const { container } = render(
        <Select
          role="group"
          aria-required="true"
          options={[
            {
              value: '123',
            },
            {
              value: '1234',
            },
            {
              value: '12345',
            },
          ]}
        />,
      );

      const wrapper = container.querySelector('.rc-select');
      expect(wrapper).not.toHaveAttribute('role');
      expect(wrapper).not.toHaveAttribute('aria-required');

      const input = container.querySelector('input');
      expect(input).toHaveAttribute('role', 'group');
      expect(input).toHaveAttribute('aria-required', 'true');
    });
  });

  describe('Select Input attributes', () => {
    it('should have correct aria and role attributes by default', () => {
      const { container } = render(
        <Select
          options={[
            {
              value: '123',
            },
            {
              value: '1234',
            },
            {
              value: '12345',
            },
          ]}
        />,
      );

      const input = container.querySelector('input');
      expect(input).toHaveAttribute('role', 'combobox');
      // https://github.com/ant-design/ant-design/issues/57904
      expect(input).toHaveAttribute('type', 'text');
      expect(input).not.toHaveAttribute('list');
      expect(input).toHaveAttribute('aria-expanded', 'false');
      expect(input).toHaveAttribute('aria-haspopup', 'listbox');
      expect(input).not.toHaveAttribute('aria-owns');
      expect(input).toHaveAttribute('aria-autocomplete', 'list');
      expect(input).not.toHaveAttribute('aria-controls');
      expect(input).not.toHaveAttribute('aria-activedescendant');
    });

    it('only references an active option after keyboard navigation', () => {
      const { container } = render(
        <Select id="select" open defaultActiveFirstOption={false} options={[{ value: 'A' }]} />,
      );

      const input = container.querySelector('input');
      expect(input).not.toHaveAttribute('aria-activedescendant');
      keyDown(input, KeyCode.DOWN);
      expect(input).toHaveAttribute('aria-activedescendant', 'select_list_0');
      expect(document.getElementById('select_list_0')).toHaveAttribute('role', 'option');
    });

    it('removes the active descendant when no options remain', () => {
      const { container, rerender } = render(
        <Select id="select" open options={[{ value: 'A' }]} />,
      );
      const input = container.querySelector('input');
      expect(input).toHaveAttribute('aria-activedescendant', 'select_list_0');

      rerender(<Select id="select" open options={[]} notFoundContent="Empty" />);
      expect(input).toHaveAttribute('aria-expanded', 'true');
      expect(input).not.toHaveAttribute('aria-activedescendant');
    });

    it('should have correct aria and role attributes when open', () => {
      const { container } = render(
        <Select
          id="select"
          open
          options={[
            {
              value: '123',
            },
            {
              value: '1234',
            },
            {
              value: '12345',
            },
          ]}
        />,
      );

      const input = container.querySelector('input');
      expect(input).toHaveAttribute('role', 'combobox');
      expect(input).toHaveAttribute('aria-expanded', 'true');
      expect(input).toHaveAttribute('aria-haspopup', 'listbox');
      expect(input).toHaveAttribute('aria-owns', 'select_list');
      expect(input).toHaveAttribute('aria-autocomplete', 'list');
      expect(input).toHaveAttribute('aria-controls', 'select_list');
      expect(input).toHaveAttribute('aria-activedescendant', 'select_list_0');
    });

    // https://github.com/ant-design/ant-design/issues/xxxxx
    it('aria-disabled should be set on disabled options', () => {
      const { container } = render(
        <Select
          open
          options={[
            { label: 'Option A', value: 'a' },
            { label: 'Option B', value: 'b', disabled: true },
            { label: 'Option C', value: 'c' },
          ]}
        />,
      );

      const optionItems = container.querySelectorAll('[role="option"]');
      const optionA = Array.from(optionItems).find((el) => el.textContent === 'a');
      const optionB = Array.from(optionItems).find((el) => el.textContent === 'b');
      expect(optionA).not.toHaveAttribute('aria-disabled', 'true');
      expect(optionB).toHaveAttribute('aria-disabled', 'true');
    });
  });
});
