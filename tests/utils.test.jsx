import React from 'react';
import Select from '../src';
import { convertChildrenToData } from '../src/utils/legacyUtil';
import { flattenOptions, getSeparatedContent } from '../src/utils/valueUtil';

describe('Utils', () => {
  describe('legacy', () => {
    it('convertChildrenToData', () => {
      const node = (
        <Select>
          <Select.Option key="light">Light</Select.Option>
          <Select.OptGroup label="Group">
            <Select.Option value="bamboo">Bamboo</Select.Option>
          </Select.OptGroup>
          {null}
          2333
          <span>Not Good</span>
        </Select>
      );

      expect(convertChildrenToData(node.props.children)).toEqual([
        { key: 'light', value: 'light', children: 'Light' },
        {
          key: '__RC_SELECT_GRP__1__',
          label: 'Group',
          options: [{ key: null, children: 'Bamboo', value: 'bamboo' }],
        },
        { key: null, children: 'Not Good', value: null },
      ]);
    });
  });

  describe('value', () => {
    it('flattenOptions', () => {
      const raw = [{ key: 1 }, { options: [{ key: 2 }] }];
      expect(flattenOptions(raw)).toEqual([
        { key: 1, groupOption: false, data: { key: 1 } },
        { key: 'rc-index-key-1', group: true, data: { options: [{ key: 2 }] } },
        { key: 2, groupOption: true, data: { key: 2 } },
      ]);
    });

    describe('getSeparatedContent', () => {
      it('applies overlapping separators in caller order before limiting the result', () => {
        expect(getSeparatedContent('0abc1', ['ab', 'bc'])).toEqual(['0', 'c1']);
        expect(getSeparatedContent('0abc1', ['bc', 'ab'])).toEqual(['0a', '1']);
        expect(getSeparatedContent(',,a;;b,c', [',', ';'], 2)).toEqual(['a', 'b']);
        expect(getSeparatedContent(',,,', [','])).toEqual([]);
        expect(getSeparatedContent('a,b', [','], 0)).toEqual([]);
      });

      it('stops at an empty separator and preserves earlier splits', () => {
        expect(getSeparatedContent('a,b;c', [',', '', ';'])).toEqual(['a', 'b;c']);
      });

      it('keeps the order of a large pasted list with repeated separators', () => {
        const values = Array.from({ length: 10000 }, (_, i) => String(i));
        expect(getSeparatedContent(values.join(',;'), [',', ';'])).toEqual(values);
      });

      it('basic', () => {
        expect(getSeparatedContent('One,Two,Three', [','])).toEqual(['One', 'Two', 'Three']);
      });

      it('match', () => {
        expect(getSeparatedContent('1 2,3;4;5,,,,;6 7,8 ', [' ', ',', ';'])).toEqual([
          '1',
          '2',
          '3',
          '4',
          '5',
          '6',
          '7',
          '8',
        ]);
      });

      it('not match', () => {
        expect(getSeparatedContent('12312313123123', [' ', ','])).toEqual(null);
        expect(getSeparatedContent('12312313123123', [])).toEqual(null);
      });
    });
  });
});
