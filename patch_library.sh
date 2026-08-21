#!/bin/bash
sed -i -e '/{[/]* Library [*]/,/<[/]section>/!b' -e '/<[/]section>/!d' -e '/<[/]section>/r library_replacement.txt' -e 'd' src/App.tsx
