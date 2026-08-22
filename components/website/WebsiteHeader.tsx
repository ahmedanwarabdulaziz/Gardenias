'use client';

import { useEffect, useRef, useState } from 'react';
import {
  AppBar,
  Toolbar,
  Button,
  Box,
  IconButton,
  Drawer,
  List,
  ListItem,
  ListItemButton,
  ListItemText,
  Container,
  Typography,
  Paper,
  Divider,
} from '@mui/material';
import { List as MenuIcon, Phone, CaretDown, UserCircle } from 'phosphor-react';
import Image from 'next/image';
import Link from 'next/link';
import { PublicCategory, PublicService } from '@/lib/publicCategoryService';
import { PublicStaffMember } from '@/lib/publicStaffService';
import { PublicCategoryData, PublicServiceData, PublicStaffData } from '@/lib/publicSiteData';
import { createClient } from '@/lib/supabase/client';

const navigationItems = [
  { label: 'Home', href: '/' },
  { label: 'About Us', href: '/about' },
  { label: 'Services', href: '/services', hasDropdown: true, type: 'services' },
  { label: 'Staff', href: '/staff', hasDropdown: true, type: 'staff' },
  { label: 'Contact', href: '/contact' },
];

interface WebsiteHeaderProps {
  initialCategories: PublicCategoryData[];
  initialServices: PublicServiceData[];
  initialStaff: PublicStaffData[];
}

export default function WebsiteHeader({ initialCategories, initialServices, initialStaff }: WebsiteHeaderProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  // Single source of truth for which desktop dropdown is open — replaces
  // the old two-boolean setup, which let both menus independently race
  // against their own unmanaged setTimeout closers.
  const [openMenu, setOpenMenu] = useState<'services' | 'staff' | null>(null);
  const [mobileServicesOpen, setMobileServicesOpen] = useState(false);
  const [mobileStaffOpen, setMobileStaffOpen] = useState(false);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const closeTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Convert server types to client types (they're compatible)
  const categories = initialCategories as PublicCategory[];
  const services = initialServices as PublicService[];
  const staff = initialStaff as PublicStaffMember[];

  useEffect(() => {
    const supabase = createClient();
    supabase.auth.getUser().then(({ data: { user } }) => setIsLoggedIn(!!user));
    const { data: subscription } = supabase.auth.onAuthStateChange((_event, session) => {
      setIsLoggedIn(!!session?.user);
    });
    return () => subscription.subscription.unsubscribe();
  }, []);

  // The previous version attached onMouseEnter/onMouseLeave to BOTH the
  // trigger and the dropdown panel and closed on a bare setTimeout that was
  // never cancelled — rapid in/out hovering stacked up multiple pending
  // closes that fired out of order, which is what produced the glitchy/
  // stuck-open-or-shut feeling. This keeps one timeout ref, always
  // cleared before scheduling a new one, and the open/close handlers live
  // only on the shared wrapper so there's a single continuous hover region
  // instead of two elements racing each other.
  const openMenuNow = (menu: 'services' | 'staff') => {
    if (closeTimeoutRef.current) {
      clearTimeout(closeTimeoutRef.current);
      closeTimeoutRef.current = null;
    }
    setOpenMenu(menu);
  };

  const scheduleMenuClose = () => {
    if (closeTimeoutRef.current) clearTimeout(closeTimeoutRef.current);
    closeTimeoutRef.current = setTimeout(() => setOpenMenu(null), 150);
  };

  useEffect(() => {
    return () => {
      if (closeTimeoutRef.current) clearTimeout(closeTimeoutRef.current);
    };
  }, []);

  const handleDrawerToggle = () => {
    setMobileOpen(!mobileOpen);
  };

  const handleMenuClose = () => {
    if (closeTimeoutRef.current) {
      clearTimeout(closeTimeoutRef.current);
      closeTimeoutRef.current = null;
    }
    setOpenMenu(null);
    setMobileServicesOpen(false);
    setMobileStaffOpen(false);
  };

  const drawer = (
    <Box sx={{ textAlign: 'center', py: 1 }}>
      <Box sx={{ mb: 1, px: 1, display: 'flex', justifyContent: 'center' }} onClick={handleDrawerToggle}>
        <Image
          src="/images/logo.png"
          alt="Gardenias Healthcare Clinic"
          width={320}
          height={110}
          style={{ objectFit: 'contain' }}
        />
      </Box>
      <List>
        {navigationItems.map((item) => (
          <Box key={item.label}>
            <ListItem disablePadding>
              {item.hasDropdown ? (
                <ListItemButton 
                  onClick={() => {
                    if (item.type === 'services') {
                      setMobileServicesOpen(!mobileServicesOpen);
                    } else if (item.type === 'staff') {
                      setMobileStaffOpen(!mobileStaffOpen);
                    }
                  }}
                  sx={{ 
                    py: 1.5,
                    '&:hover': { 
                      bgcolor: 'rgba(0, 141, 128, 0.08)' 
                    }
                  }}
                >
                  <ListItemText 
                    primary={item.label}
                    primaryTypographyProps={{
                      fontFamily: '"Source Sans Pro", sans-serif',
                      fontWeight: 500,
                      color: '#008d80',
                    }}
                  />
                  <CaretDown 
                    size={16} 
                    weight="bold" 
                    style={{ 
                      transform: (item.type === 'services' && mobileServicesOpen) || (item.type === 'staff' && mobileStaffOpen) ? 'rotate(180deg)' : 'rotate(0deg)',
                      transition: 'transform 0.3s ease'
                    }} 
                  />
                </ListItemButton>
              ) : (
                <ListItemButton 
                  component={Link} 
                  href={item.href}
                  onClick={handleDrawerToggle}
                  sx={{ 
                    py: 1.5,
                    '&:hover': { 
                      bgcolor: 'rgba(0, 141, 128, 0.08)' 
                    }
                  }}
                >
                  <ListItemText 
                    primary={item.label}
                    primaryTypographyProps={{
                      fontFamily: '"Source Sans Pro", sans-serif',
                      fontWeight: 500,
                      color: '#008d80',
                    }}
                  />
                </ListItemButton>
              )}
            </ListItem>
            
            {/* Services Submenu */}
            {item.hasDropdown && item.type === 'services' && mobileServicesOpen && (
              <Box sx={{ bgcolor: '#f5f5f5', pl: 2 }}>
                {categories.map((category) => {
                  const categoryServices = services.filter(s => s.categoryId === category.id);
                  return categoryServices.length > 0 ? (
                    <Box key={category.id} sx={{ py: 1 }}>
                      <Typography
                        sx={{
                          fontFamily: '"Source Sans Pro", sans-serif',
                          fontSize: '0.85rem',
                          fontWeight: 700,
                          color: '#333',
                          px: 2,
                          py: 0.5,
                        }}
                      >
                        {category.name}
                      </Typography>
                      {categoryServices.map((service) => (
                        <ListItemButton
                          key={service.id}
                          component={Link}
                          href={`/services/${service.slug || service.id}`}
                          onClick={() => {
                            handleDrawerToggle();
                            setMobileServicesOpen(false);
                          }}
                          sx={{
                            py: 1,
                            pl: 3,
                            '&:hover': {
                              bgcolor: 'rgba(0, 141, 128, 0.08)',
                            },
                          }}
                        >
                          <ListItemText
                            primary={service.name}
                            primaryTypographyProps={{
                              fontFamily: '"Source Sans Pro", sans-serif',
                              fontSize: '0.9rem',
                              fontWeight: 400,
                              color: '#666',
                            }}
                          />
                        </ListItemButton>
                      ))}
                    </Box>
                  ) : null;
                })}
              </Box>
            )}

            {/* Staff Submenu */}
            {item.hasDropdown && item.type === 'staff' && mobileStaffOpen && (
              <Box sx={{ bgcolor: '#f5f5f5', pl: 2 }}>
                {staff.map((member) => (
                  <ListItemButton
                    key={member.id}
                    component={Link}
                    href={`/staff/${member.slug}`}
                    onClick={() => {
                      handleDrawerToggle();
                      setMobileStaffOpen(false);
                    }}
                    sx={{
                      py: 1.5,
                      pl: 3,
                      '&:hover': {
                        bgcolor: 'rgba(0, 141, 128, 0.08)',
                      },
                    }}
                  >
                    <ListItemText
                      primary={member.name}
                      secondary={member.title}
                      primaryTypographyProps={{
                        fontFamily: '"Source Sans Pro", sans-serif',
                        fontSize: '0.95rem',
                        fontWeight: 600,
                        color: '#333',
                      }}
                      secondaryTypographyProps={{
                        fontFamily: '"Source Sans Pro", sans-serif',
                        fontSize: '0.8rem',
                        color: '#666',
                      }}
                    />
                  </ListItemButton>
                ))}
              </Box>
            )}
          </Box>
        ))}
        <ListItem disablePadding>
          <ListItemButton
            component={Link}
            href={isLoggedIn ? '/account' : '/account/login'}
            onClick={handleDrawerToggle}
            sx={{
              py: 1.5,
              '&:hover': { bgcolor: 'rgba(0, 141, 128, 0.08)' },
            }}
          >
            <ListItemText
              primary={isLoggedIn ? 'My Account' : 'Sign In'}
              primaryTypographyProps={{
                fontFamily: '"Source Sans Pro", sans-serif',
                fontWeight: 500,
                color: '#008d80',
              }}
            />
          </ListItemButton>
        </ListItem>
      </List>
    </Box>
  );

  return (
    <>
      <AppBar 
        position="sticky" 
        elevation={0}
        sx={{ 
          background: 'linear-gradient(135deg, rgba(255, 255, 255, 0.9) 0%, rgba(255, 255, 255, 0.7) 100%)',
          backdropFilter: 'blur(20px) saturate(180%)',
          borderBottom: '1px solid rgba(255, 255, 255, 0.3)',
          boxShadow: '0 8px 32px 0 rgba(31, 38, 135, 0.15)',
          '&::before': {
            content: '""',
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            height: '1px',
            background: 'linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.8), transparent)',
          }
        }}
      >
        <Container maxWidth="lg">
          <Toolbar 
            sx={{ 
              px: 0,
              py: { xs: 0, md: 0.5 }, 
              minHeight: { xs: 56, md: 64 },
              justifyContent: { xs: 'center', md: 'space-between' },
              position: 'relative'
            }}
          >
            <IconButton
              aria-label="open drawer"
              edge="start"
              onClick={handleDrawerToggle}
              sx={{ 
                position: { xs: 'absolute', md: 'static' },
                left: { xs: 0, md: 'auto' },
                display: { md: 'none' },
                color: '#008d80' // Green brand color
              }}
            >
              <MenuIcon size={24} weight="bold" />
            </IconButton>
            
            <Box sx={{ display: 'flex', alignItems: 'center', overflow: 'hidden', flex: 1, justifyContent: { xs: 'center', md: 'flex-start' } }}>
              <Link href="/" style={{ display: 'flex', alignItems: 'center', textDecoration: 'none', maxWidth: '100%' }}>
                <Box sx={{ 
                  width: { xs: '200px', sm: 280, md: 380, lg: 480 }, 
                  height: { xs: 60, sm: 80, md: 95, lg: 120 },
                  position: 'relative',
                  my: -1,
                  flexShrink: 0,
                  '& img': {
                    objectPosition: 'center !important',
                    '@media (min-width: 900px)': {
                      objectPosition: 'left center !important'
                    }
                  }
                }}>
                  <Image
                    src="/images/logo.png"
                    alt="Gardenias Healthcare Clinic"
                    fill
                    priority
                    sizes="(max-width: 600px) 200px, (max-width: 900px) 280px, (max-width: 1200px) 380px, 480px"
                    style={{ objectFit: 'contain' }}
                  />
                </Box>
              </Link>
            </Box>

            <Box sx={{ display: { xs: 'none', md: 'flex' }, gap: { md: 0.5, lg: 1 }, alignItems: 'center' }}>
              {navigationItems.map((item) => (
                <Box
                  key={item.label}
                  onMouseEnter={() => {
                    if (item.hasDropdown) {
                      openMenuNow(item.type as 'services' | 'staff');
                    }
                  }}
                  onMouseLeave={() => {
                    if (item.hasDropdown) {
                      scheduleMenuClose();
                    }
                  }}
                  onFocus={() => {
                    if (item.hasDropdown) {
                      openMenuNow(item.type as 'services' | 'staff');
                    }
                  }}
                  onBlur={() => {
                    if (item.hasDropdown) {
                      scheduleMenuClose();
                    }
                  }}
                  onKeyDown={(e) => {
                    if (item.hasDropdown && e.key === 'Escape') {
                      handleMenuClose();
                    }
                  }}
                  sx={{ position: 'relative' }}
                >
                  <Button
                    component={Link}
                    href={item.href}
                    endIcon={item.hasDropdown ? <CaretDown size={16} weight="bold" /> : null}
                    aria-haspopup={item.hasDropdown ? 'true' : undefined}
                    aria-expanded={item.hasDropdown ? openMenu === item.type : undefined}
                    sx={{
                      // #008d80 measures ~4.1:1 on white, just under the 4.5:1
                      // AA threshold for normal-weight text at this size —
                      // #007067 (already used as the hover shade elsewhere)
                      // clears it.
                      color: '#007067',
                      textTransform: 'none',
                      fontFamily: '"Source Sans Pro", sans-serif',
                      fontWeight: 600,
                      fontSize: { md: '0.95rem', lg: '1rem' },
                      px: { md: 1.5, lg: 2 },
                      py: 1,
                      minWidth: 'auto',
                      whiteSpace: 'nowrap',
                      '&:hover': {
                        bgcolor: 'rgba(0, 141, 128, 0.08)',
                        color: '#006b5f'
                      }
                    }}
                  >
                    {item.label}
                  </Button>

                  {/* Services Mega Menu Dropdown */}
                  {item.hasDropdown && item.type === 'services' && openMenu === 'services' && categories.length > 0 && (
                    <Paper
                      sx={{
                        position: 'absolute',
                        top: '100%',
                        left: { xs: '50%', md: '50%' },
                        transform: 'translateX(-50%)',
                        mt: 0,
                        pt: 0.5,
                        width: { xs: 'calc(100vw - 32px)', sm: '600px', md: '700px', lg: '800px' },
                        maxWidth: { xs: 'calc(100vw - 32px)', md: '90vw' },
                        maxHeight: { xs: '70vh', md: '80vh' },
                        overflowY: 'auto',
                        boxShadow: '0 16px 48px rgba(0,0,0,0.2)',
                        borderRadius: '16px',
                        border: '2px solid #008d8020',
                        zIndex: 1300,
                        animation: 'slideDown 0.3s ease-out',
                        '@keyframes slideDown': {
                          from: {
                            opacity: 0,
                            transform: 'translateX(-50%) translateY(-10px)',
                          },
                          to: {
                            opacity: 1,
                            transform: 'translateX(-50%) translateY(0)',
                          },
                        },
                      }}
                    >
                      <Box sx={{ p: { xs: 2, sm: 2.5, md: 3 } }}>
                        {/* Header */}
                        <Typography
                          sx={{
                            fontFamily: '"Playfair Display", serif',
                            fontSize: { xs: '1.25rem', md: '1.5rem' },
                            fontWeight: 700,
                            color: '#008d80',
                            mb: { xs: 2, md: 3 },
                          }}
                        >
                          Our Services
                        </Typography>

                        {/* Categories Columns */}
                        <Box
                          sx={{
                            columnCount: { xs: 1, sm: 2 },
                            columnGap: { xs: 2, md: 4 },
                          }}
                        >
                          {categories.map((category) => {
                            const categoryServices = services.filter(s => s.categoryId === category.id);
                            
                            return (
                              <Box 
                                key={category.id}
                                sx={{
                                  breakInside: 'avoid',
                                  mb: 2,
                                }}
                              >
                                {/* Category Header */}
                                <Box
                                  sx={{
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: 1.5,
                                    mb: 1.5,
                                    pb: 1,
                                    borderBottom: `2px solid ${category.accentColor}30`,
                                  }}
                                >
                                  <Box
                                    sx={{
                                      width: 8,
                                      height: 8,
                                      borderRadius: '50%',
                                      bgcolor: category.accentColor,
                                    }}
                                  />
                                  <Typography
                                    sx={{
                                      fontFamily: '"Source Sans Pro", sans-serif',
                                      fontSize: { xs: '0.9rem', sm: '1rem' },
                                      fontWeight: 700,
                                      color: '#333',
                                    }}
                                  >
                                    {category.name}
                                  </Typography>
                                </Box>

                                {/* Services List */}
                                <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0 }}>
                                  {categoryServices.length > 0 ? (
                                    categoryServices.map((service) => (
                                      <Link
                                        key={service.id}
                                        href={`/services/${service.slug || service.id}`}
                                        style={{ textDecoration: 'none' }}
                                        onClick={handleMenuClose}
                                      >
                                        <Box
                                          sx={{
                                            px: { xs: 1.5, sm: 2 },
                                            py: { xs: 0.75, sm: 1 },
                                            minHeight: '44px',
                                            display: 'flex',
                                            alignItems: 'center',
                                            borderRadius: '8px',
                                            transition: 'all 0.2s ease',
                                            '&:hover': {
                                              bgcolor: `${category.accentColor}10`,
                                              transform: 'translateX(4px)',
                                            },
                                          }}
                                        >
                                          <Typography
                                            sx={{
                                              fontFamily: '"Source Sans Pro", sans-serif',
                                              fontSize: { xs: '0.85rem', sm: '0.95rem' },
                                              fontWeight: 500,
                                              color: '#666',
                                              '&:hover': {
                                                color: category.accentColor,
                                              },
                                            }}
                                          >
                                            {service.name}
                                          </Typography>
                                        </Box>
                                      </Link>
                                    ))
                                  ) : (
                                    <Typography
                                      sx={{
                                        fontFamily: '"Source Sans Pro", sans-serif',
                                        fontSize: '0.85rem',
                                        color: '#767676',
                                        fontStyle: 'italic',
                                        px: 2,
                                      }}
                                    >
                                      No services available
                                    </Typography>
                                  )}
                                </Box>
                              </Box>
                            );
                          })}
                        </Box>

                        {/* View All Services Link */}
                        <Divider sx={{ my: 3 }} />
                        <Link href="/services" style={{ textDecoration: 'none' }} onClick={handleMenuClose}>
                          <Box
                            sx={{
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              gap: 1,
                              py: 2,
                              borderRadius: '8px',
                              transition: 'all 0.3s ease',
                              '&:hover': {
                                bgcolor: '#008d8010',
                              },
                            }}
                          >
                            <Typography
                              sx={{
                                fontFamily: '"Source Sans Pro", sans-serif',
                                fontSize: '1rem',
                                fontWeight: 700,
                                color: '#008d80',
                              }}
                            >
                              View All Services
                            </Typography>
                            <Box sx={{ fontSize: '1.2rem', color: '#008d80' }}>→</Box>
                          </Box>
                        </Link>
                      </Box>
                    </Paper>
                  )}

                  {/* Staff Dropdown Menu */}
                  {item.hasDropdown && item.type === 'staff' && openMenu === 'staff' && staff.length > 0 && (
                    <Paper
                      sx={{
                        position: 'absolute',
                        top: '100%',
                        left: { xs: '50%', md: '50%' },
                        transform: 'translateX(-50%)',
                        mt: 0,
                        pt: 0.5,
                        width: { xs: 'calc(100vw - 32px)', sm: '350px', md: '400px' },
                        maxWidth: { xs: 'calc(100vw - 32px)', md: '90vw' },
                        maxHeight: { xs: '70vh', md: '80vh' },
                        overflowY: 'auto',
                        boxShadow: '0 16px 48px rgba(0,0,0,0.2)',
                        borderRadius: '16px',
                        border: '2px solid #008d8020',
                        zIndex: 1300,
                        animation: 'slideDown 0.3s ease-out',
                        '@keyframes slideDown': {
                          from: {
                            opacity: 0,
                            transform: 'translateX(-50%) translateY(-10px)',
                          },
                          to: {
                            opacity: 1,
                            transform: 'translateX(-50%) translateY(0)',
                          },
                        },
                      }}
                    >
                      <Box sx={{ p: { xs: 2, sm: 2.5, md: 3 } }}>
                        {/* Header */}
                        <Typography
                          sx={{
                            fontFamily: '"Playfair Display", serif',
                            fontSize: { xs: '1.25rem', md: '1.5rem' },
                            fontWeight: 700,
                            color: '#008d80',
                            mb: { xs: 2, md: 3 },
                          }}
                        >
                          Meet Our Team
                        </Typography>

                        {/* Staff List */}
                        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0 }}>
                          {staff.map((member) => (
                            <Link
                              key={member.id}
                              href={`/staff/${member.slug}`}
                              style={{ textDecoration: 'none' }}
                              onClick={handleMenuClose}
                            >
                              <Box
                                sx={{
                                  display: 'flex',
                                  alignItems: 'center',
                                  gap: { xs: 1.5, sm: 2 },
                                  px: { xs: 1.5, sm: 2 },
                                  py: { xs: 1.5, sm: 2 },
                                  minHeight: '44px',
                                  borderRadius: '12px',
                                  transition: 'all 0.2s ease',
                                  '&:hover': {
                                    bgcolor: '#008d8010',
                                    transform: 'translateX(4px)',
                                  },
                                }}
                              >
                                <Box
                                  sx={{
                                    position: 'relative',
                                    width: 48,
                                    height: 48,
                                    borderRadius: '50%',
                                    overflow: 'hidden',
                                    bgcolor: '#008d80',
                                    color: 'white',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    fontFamily: '"Source Sans Pro", sans-serif',
                                    fontWeight: 700,
                                    fontSize: '1.2rem',
                                    flexShrink: 0,
                                  }}
                                >
                                  {member.picture ? (
                                    <Image src={member.picture} alt={member.name} fill sizes="48px" style={{ objectFit: 'cover' }} />
                                  ) : (
                                    member.name.charAt(0).toUpperCase()
                                  )}
                                </Box>
                                <Box sx={{ flex: 1, minWidth: 0 }}>
                                  <Typography
                                    sx={{
                                      fontFamily: '"Source Sans Pro", sans-serif',
                                      fontSize: { xs: '0.9rem', sm: '1rem' },
                                      fontWeight: 600,
                                      color: '#333',
                                      overflow: 'hidden',
                                      textOverflow: 'ellipsis',
                                      whiteSpace: 'nowrap',
                                    }}
                                  >
                                    {member.name}
                                  </Typography>
                                  <Typography
                                    sx={{
                                      fontFamily: '"Source Sans Pro", sans-serif',
                                      fontSize: { xs: '0.75rem', sm: '0.85rem' },
                                      color: '#666',
                                      overflow: 'hidden',
                                      textOverflow: 'ellipsis',
                                      whiteSpace: 'nowrap',
                                    }}
                                  >
                                    {member.title}
                                  </Typography>
                                </Box>
                              </Box>
                            </Link>
                          ))}
                        </Box>

                        {/* View All Staff Link */}
                        <Divider sx={{ my: 3 }} />
                        <Link href="/staff" style={{ textDecoration: 'none' }} onClick={handleMenuClose}>
                          <Box
                            sx={{
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              gap: 1,
                              py: 2,
                              borderRadius: '8px',
                              transition: 'all 0.3s ease',
                              '&:hover': {
                                bgcolor: '#008d8010',
                              },
                            }}
                          >
                            <Typography
                              sx={{
                                fontFamily: '"Source Sans Pro", sans-serif',
                                fontSize: '1rem',
                                fontWeight: 700,
                                color: '#008d80',
                              }}
                            >
                              View All Staff
                            </Typography>
                            <Box sx={{ fontSize: '1.2rem', color: '#008d80' }}>→</Box>
                          </Box>
                        </Link>
                      </Box>
                    </Paper>
                  )}
                </Box>
              ))}

              <Button
                component={Link}
                href={isLoggedIn ? '/account' : '/account/login'}
                startIcon={<UserCircle size={18} weight="bold" />}
                sx={{
                  color: '#008d80',
                  textTransform: 'none',
                  fontFamily: '"Source Sans Pro", sans-serif',
                  fontWeight: 600,
                  fontSize: { md: '0.95rem', lg: '1rem' },
                  px: { md: 1.5, lg: 2 },
                  py: 1,
                  minWidth: 'auto',
                  whiteSpace: 'nowrap',
                  '&:hover': {
                    bgcolor: 'rgba(0, 141, 128, 0.08)',
                    color: '#006b5f',
                  },
                }}
              >
                {isLoggedIn ? 'My Account' : 'Sign In'}
              </Button>

              <Button
                component={Link}
                href="/book"
                startIcon={<Phone size={18} weight="bold" />}
                sx={{ 
                  ml: { md: 1, lg: 2 },
                  bgcolor: '#008d80', // Green (primary)
                  color: 'white',
                  textTransform: 'none',
                  fontFamily: '"Source Sans Pro", sans-serif',
                  fontWeight: 600,
                  fontSize: { md: '0.95rem', lg: '1rem' },
                  px: { md: 2, lg: 3 },
                  py: 1,
                  borderRadius: '8px',
                  whiteSpace: 'nowrap',
                  '&:hover': {
                    bgcolor: '#006b5f',
                  }
                }}
              >
                Book Appointment
              </Button>
            </Box>
          </Toolbar>
        </Container>
      </AppBar>

      <Drawer
        variant="temporary"
        open={mobileOpen}
        onClose={handleDrawerToggle}
        ModalProps={{
          keepMounted: true,
        }}
        sx={{
          display: { xs: 'block', md: 'none' },
          '& .MuiDrawer-paper': {
            boxSizing: 'border-box',
            width: 280,
          },
        }}
      >
        {drawer}
      </Drawer>
    </>
  );
}