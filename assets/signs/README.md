# Sign animations (text → sign)

Add one **GIF or MP4** per vocabulary word:

```
book.gif
drink.gif
...
```

Then register each in `constants/signAssets.ts`:

```ts
export const SIGN_MEDIA = {
  book: require('./book.gif'),
  drink: require('./drink.gif'),
};
```

Until files are added, the app shows motion hints and plays **whole sentences** word-by-word.
