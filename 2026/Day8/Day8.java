
public class Day8 {
    private static final int LEN = 16;
    private static final String seed = "nctkdbwv";
    public static void main(String[] args) {
        part1(1313);
        part2(100000000000000L + 1313);
    }

    private static void part1(long start) {
        StringBuilder sb = new StringBuilder();
        for (int i=0; i < LEN; i++) {
            sb.append(getChar(start + i - 1));
        }
        System.out.println("Part 1: " + sb.toString());
    }

    private static void part2(long start) {
        StringBuilder sb = new StringBuilder();
        for (int i=0; i < LEN; i++) {
            sb.append(getChar(start + i - 1));
        }
        System.out.println("Part 2: " + sb.toString());
    }

    private static char getChar(long p) {
        int base = seed.length();
        while (p >= base) {
            long n = (long) Math.sqrt(2 * (p - base));

            while ((base + n*(n+1)/2) <= p) {
                n++;
            }
            while ((base + n*(n-1)/2) > p) {
                n--;
            }
            final long k = p - base - n*(n-1)/2;
            p = 2*n - 2 - k;
        }
        return seed.charAt((int) p);
    }
}