import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import CardActionArea from '@mui/material/CardActionArea';
import Grid from '@mui/material/Grid';
import IconButton from '@mui/material/IconButton';
import Typography from '@mui/material/Typography';
import CloseIcon from '@mui/icons-material/Close';
import MovieIcon from '@mui/icons-material/Movie';
import { posterFor, type SavedTitle } from '../lib/library';

interface TitleRowProps {
  heading: string;
  items: SavedTitle[];
  caption: (t: SavedTitle) => string;
  onOpen: (t: SavedTitle) => void;
  onRemove?: (t: SavedTitle) => void;
}

/** A labelled grid of saved titles (Recently opened, My List). */
export default function TitleRow({ heading, items, caption, onOpen, onRemove }: TitleRowProps) {
  if (items.length === 0) return null;
  return (
    <Box component="section" aria-label={heading} sx={{ mb: 4 }}>
      <Typography variant="h6" sx={{ mb: 1.5 }}>{heading}</Typography>
      <Grid container spacing={2}>
        {items.map((t) => {
          const poster = posterFor(t.imdb);
          return (
            <Grid size={{ xs: 4, sm: 3, md: 2, tv: 2 }} key={`${t.type}:${t.id}`}>
              <Card sx={{ position: 'relative', height: '100%' }}>
                <CardActionArea onClick={() => onOpen(t)} sx={{ height: '100%' }}>
                  <Box sx={{ aspectRatio: '2/3', bgcolor: 'var(--void-elevated)', display: 'grid', placeItems: 'center' }}>
                    {poster ? (
                      <Box component="img" src={poster} alt="" loading="lazy" sx={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                    ) : (
                      <MovieIcon sx={{ fontSize: 40, color: 'var(--accent)' }} />
                    )}
                  </Box>
                  <Box sx={{ p: 1.25 }}>
                    <Typography variant="subtitle2" fontWeight={600} noWrap title={t.title}>{t.title}</Typography>
                    <Typography variant="caption" component="p" color="text.secondary" noWrap>{caption(t)}</Typography>
                  </Box>
                </CardActionArea>
                {onRemove && (
                  <IconButton
                    aria-label={`Remove ${t.title}`}
                    onClick={() => onRemove(t)}
                    size="small"
                    sx={{ position: 'absolute', top: 6, right: 6, minWidth: 36, minHeight: 36, bgcolor: 'rgba(5,5,5,0.75)', color: '#fff', '&:hover': { bgcolor: 'rgba(var(--accent-rgb),0.4)' } }}
                  >
                    <CloseIcon fontSize="small" />
                  </IconButton>
                )}
              </Card>
            </Grid>
          );
        })}
      </Grid>
    </Box>
  );
}
