using UnityEngine;

namespace AetherStrand.V2
{
    /// <summary>
    /// Mulberry32 PRNG shared by the compiler and the scalp sampler. Matches the TS
    /// <c>mulberry32</c>: the 32-bit integer is divided in double precision, so NextFloat never
    /// returns 1.0 and agrees with the JS value before the final float cast.
    /// A class (not a struct) so helper methods and local functions share one stream of state.
    /// </summary>
    public sealed class DeterministicRng
    {
        private uint _state;

        public DeterministicRng(uint seed)
        {
            _state = seed;
        }

        public uint NextU32()
        {
            unchecked
            {
                _state += 0x6D2B79F5u;
                uint t = (_state ^ (_state >> 15)) * (1u | _state);
                t = (t + ((t ^ (t >> 7)) * (61u | t))) ^ t;
                return t ^ (t >> 14);
            }
        }

        public float NextFloat() => (float)(NextU32() / 4294967296.0);

        public float NextRange(float min, float max) => min + (max - min) * NextFloat();

        public int NextInt(int maxExclusive) => Mathf.Min(maxExclusive - 1, (int)(NextFloat() * maxExclusive));
    }
}
