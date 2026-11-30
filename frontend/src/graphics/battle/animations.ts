import { PALETTE_DARK, PALETTE_DEFAULT } from "../palette";

const animations = {
    "はかいこうせん": {
        processes: [
            {
                type: 'palette',
                palette: PALETTE_DARK,
            },
            { type: 'charging' },
            {
                type: 'parallel',
                processes: [
                    {
                        type: 'palette-blink',
                        palettes: [
                            [ 3, 2, 1, 0 ],
                            [ 0, 0, 0, 0 ],
                        ],
                        count: 10,
                        rate: 1,
                    },
                    { type: 'beam', rate: 8 },
                ],
            },
            {
                type: 'sprite-fix',
                sprite: 'hit-large',
                maxTicks: 7,
                ownCoords: [96, 32],
                enmCoords: [32, 72],
            },
            {
                type: 'sprite-fix',
                sprite: 'hit-large',
                maxTicks: 7,
                ownCoords: [112, 16],
                enmCoords: [16, 56],
            },
            {
                type: 'sprite-fix',
                sprite: 'hit-large',
                maxTicks: 7,
                ownCoords: [120, 0],
                enmCoords: [8, 40],
            },
            { type: 'palette', palette: PALETTE_DEFAULT },
        ],
    }
} satisfies Record<string, object>;

export type AnimationType = keyof typeof animations;
